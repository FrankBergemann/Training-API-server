import { ConsoleLogger, Logger, LoggerService, LogLevel } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { inspect } from 'util';

/**
 * Application logger of the NestJS server, installed in src/main.ts.
 *
 * Code never injects it: classes log with AppLogger (Nest's Logger plus info()), which forwards to the application logger
 *   private readonly logger = new AppLogger(ProductsService.name);
 *   this.logger.info(`Product ${id} deleted`);
 *   this.logger.error(`Sign-in failed: ${err.message}`, err.stack);
 *
 * Levels, most severe first:
 *   fatal, error   failures                               (error with the stack trace as 2nd argument)
 *   warn           rejected requests
 *   info           what the API did: changes (create / update / delete), sign-ins, the startup summary
 *   log            Nest's own lifecycle messages (modules, routes) and other routine messages
 *   debug          reads, DTOs, query results
 *   verbose        unused
 * info is not a level of Nest: CustomLogger adds it, Nest's own loggers (tests) output it as log.
 *
 * Every message goes to the console (Nest's usual colored format) and to a log file, both with level and context.
 * The utils/ code (utils/logging/debug.ts) forwards its messages here when it runs inside the server, with its
 * area (e.g. db) as context.
 * Settings, from the environment or .env (all optional):
 *   LOG_LEVEL          most detailed level to output: fatal | error | warn | info | log (default) | debug | verbose,
 *                      or a comma-separated list of exactly the levels to output, e.g. error,warn,info
 *   LOG_CONTEXTS       comma-separated contexts (class names) whose debug and verbose messages are output,
 *                      e.g. ProductsService,AuthGuard. Unset or empty: debug/verbose of all contexts.
 *                      fatal, error, warn and log messages are always output.
 *   LOG_FILE           log file path, relative paths are resolved from the working directory (default nestjs-app.log).
 *                      Empty (LOG_FILE=): no log file.
 *   LOG_FILE_MAX_MB    when the file grows beyond this size it is renamed to <LOG_FILE>.1 (replacing an older one)
 *                      and a new file is started (default 10)
 */

/** Nest's levels plus info, which CustomLogger adds between warn and log */
export type AppLogLevel = LogLevel | 'info';

// Most severe first: LOG_LEVEL=<level> enables this level and all levels before it
const LEVELS_BY_SEVERITY: AppLogLevel[] = ['fatal', 'error', 'warn', 'info', 'log', 'debug', 'verbose'];
const DEFAULT_LOG_LEVEL: AppLogLevel = 'log';
const DEFAULT_LOG_FILE = 'nestjs-app.log';
const DEFAULT_LOG_FILE_MAX_MB = 10;
// Levels that LOG_CONTEXTS restricts
const FILTERED_LEVELS: AppLogLevel[] = ['debug', 'verbose'];

export interface LoggingSettings {
  logLevels: AppLogLevel[];
  /** Contexts whose debug and verbose messages are output, empty: all */
  contexts: Set<string>;
  /** Absolute path of the log file, undefined: no log file */
  file?: string;
  maxFileBytes: number;
}

function isLogLevel(value: string): value is AppLogLevel {
  return (LEVELS_BY_SEVERITY as string[]).includes(value);
}

export function parseLogLevels(value: string | undefined): AppLogLevel[] {
  const entries = (value ?? '').split(',').map((entry) => entry.trim().toLowerCase()).filter(Boolean);
  if (entries.length === 0) {
    entries.push(DEFAULT_LOG_LEVEL);
  }
  const unknown = entries.filter((entry) => !isLogLevel(entry));
  if (unknown.length > 0) {
    throw new Error(`LOG_LEVEL: unknown level ${unknown.join(', ')}, use one of ${LEVELS_BY_SEVERITY.join(', ')}`);
  }
  const levels = entries as AppLogLevel[];
  // A single level is a threshold, a list names exactly the levels to output
  return levels.length === 1 ? LEVELS_BY_SEVERITY.slice(0, LEVELS_BY_SEVERITY.indexOf(levels[0]) + 1) : levels;
}

export function loggingSettingsFromEnv(env: NodeJS.ProcessEnv = process.env): LoggingSettings {
  const file = env.LOG_FILE ?? DEFAULT_LOG_FILE;
  const maxMb = Number(env.LOG_FILE_MAX_MB || DEFAULT_LOG_FILE_MAX_MB);
  if (!(maxMb > 0)) {
    throw new Error(`LOG_FILE_MAX_MB must be a positive number, got ${env.LOG_FILE_MAX_MB}`);
  }
  return {
    logLevels: parseLogLevels(env.LOG_LEVEL),
    contexts: new Set((env.LOG_CONTEXTS ?? '').split(',').map((context) => context.trim()).filter(Boolean)),
    file: file.trim() ? path.resolve(file.trim()) : undefined,
    maxFileBytes: maxMb * 1024 * 1024,
  };
}

export class CustomLogger extends ConsoleLogger {
  /** The logger of the running server, undefined outside the server (scripts, tests); used by utils/logging/debug.ts */
  static active?: CustomLogger;

  private readonly settings: LoggingSettings;
  private stream?: fs.WriteStream;
  private fileBytes = 0;

  constructor(settings: LoggingSettings = loggingSettingsFromEnv()) {
    // Nest checks its own levels, info is checked in info()
    super({ logLevels: settings.logLevels.filter((level): level is LogLevel => level !== 'info') });
    this.settings = settings;
    if (settings.file) {
      this.openFile(settings.file);
    }
    CustomLogger.active = this;
  }

  /** Messages about what the API did (changes, sign-ins), between warn and log */
  info(message: unknown, ...optionalParams: unknown[]): void {
    if (!this.settings.logLevels.includes('info')) {
      return;
    }
    const { messages, context } = this.getContextAndMessagesToPrint([message, ...optionalParams]);
    this.printMessages(messages, context, 'info' as LogLevel);
  }

  /** Absolute path of the log file, undefined if there is none */
  get file(): string | undefined {
    return this.stream ? this.settings.file : undefined;
  }

  /** Short description of the active settings, logged at startup */
  describe(): string {
    const contexts = this.settings.contexts.size ? [...this.settings.contexts].join(',') : 'all';
    return `levels ${this.settings.logLevels.join(',')}; debug/verbose contexts ${contexts}; file ${this.file ?? 'none'}`;
  }

  /** Flushes and closes the log file, e.g. before a hot reload creates a new logger */
  close(): void {
    this.stream?.end();
    this.stream = undefined;
    if (CustomLogger.active === this) {
      CustomLogger.active = undefined;
    }
  }

  // All log methods of ConsoleLogger end here, after their level check
  protected printMessages(
    messages: unknown[],
    context = '',
    logLevel: LogLevel = 'log',
    writeStreamType?: 'stdout' | 'stderr',
    errorStack?: unknown,
  ): void {
    if (!this.isContextEnabled(context, logLevel)) {
      return;
    }
    super.printMessages(messages, context, logLevel, writeStreamType, errorStack);
    const prefix = `${new Date().toISOString()} ${logLevel.toUpperCase().padStart(7)} ${context ? `[${context}] ` : ''}`;
    for (const message of messages) {
      this.writeToFile(prefix + this.toText(message));
    }
  }

  protected printStackTrace(stack: string): void {
    super.printStackTrace(stack);
    if (stack) {
      this.writeToFile(stack);
    }
  }

  private isContextEnabled(context: string, logLevel: AppLogLevel): boolean {
    return (
      this.settings.contexts.size === 0 || !FILTERED_LEVELS.includes(logLevel) || this.settings.contexts.has(context)
    );
  }

  private toText(message: unknown): string {
    if (typeof message === 'string') {
      return message;
    }
    if (message instanceof Error) {
      return message.stack ?? message.message;
    }
    return inspect(message, { depth: 5, breakLength: Infinity });
  }

  private openFile(file: string): void {
    let fd: number;
    try {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      this.fileBytes = fs.existsSync(file) ? fs.statSync(file).size : 0;
      if (this.fileBytes > this.settings.maxFileBytes) {
        this.rotate(file);
      }
      // Opened synchronously, so the file exists as soon as the logger does (a later rotation can rename it)
      fd = fs.openSync(file, 'a');
    } catch (error) {
      process.stderr.write(`CustomLogger: cannot use log file ${file}, logging to the console only: ${String(error)}\n`);
      return;
    }
    // Asynchronous appends, so logging does not block request handling
    this.stream = fs.createWriteStream(file, { fd });
    this.stream.on('error', (error) => {
      process.stderr.write(`CustomLogger: writing ${file} failed, logging to the console only: ${error.message}\n`);
      this.stream = undefined;
    });
  }

  private rotate(file: string): void {
    fs.renameSync(file, `${file}.1`);
    this.fileBytes = 0;
  }

  private writeToFile(text: string): void {
    const file = this.settings.file;
    if (!this.stream || !file) {
      return;
    }
    const line = text.endsWith('\n') ? text : `${text}\n`;
    this.stream.write(line);
    this.fileBytes += Buffer.byteLength(line);
    if (this.fileBytes > this.settings.maxFileBytes) {
      // The old stream still flushes its pending lines into the renamed file
      this.stream.end();
      this.stream = undefined;
      try {
        this.rotate(file);
      } catch (error) {
        process.stderr.write(`CustomLogger: rotating ${file} failed: ${String(error)}\n`);
      }
      this.openFile(file);
    }
  }
}

/**
 * Nest's Logger plus info(). Classes of the server log with it:
 *   private readonly logger = new AppLogger(ProductsService.name);
 * Behind CustomLogger, info() has its own level; behind any other logger (e.g. Nest's TestingLogger) it is a log().
 */
export class AppLogger extends Logger {
  info(message: unknown, context?: string): void {
    const target = this.localInstance as LoggerService & { info?: (message: unknown, context?: string) => void };
    const ctx = context ?? this.context;
    if (typeof target.info === 'function') {
      target.info(message, ...(ctx ? [ctx] : []));
    } else {
      target.log(message, ...(ctx ? [ctx] : []));
    }
  }
}
