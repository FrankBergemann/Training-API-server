/**
 * Logging of the utils/ code (same concept as ../playwright-course/utils/logging/debug.ts): a logger per area with
 * the levels error, warn, info, log and debug, filtered by the same LOG_* settings as the API server.
 *
 * Usage:
 *   import { logger } from '../../logging/debug';
 *   const log = logger('db');
 *   log.info('✅ Database initialization complete!');
 *   log.debug('User 1:', user1);
 *   log.error('✗ Error creating user:', error);
 * debugLog(area) is the same as logger(area).debug.
 *
 * Levels, most severe first:
 *   error     errors                                    console.error
 *   warn      warnings                                  console.warn
 *   info      the results a script reports to its user  console.log, without the [area] prefix
 *             (progress and results of the DB commands)
 *   log       other informational messages              console.log
 *   debug     details, opt-in per area (see below)      console.log
 *
 * Settings, from the environment or .env of the project root (the environment wins). They are the settings of the
 * API server too (utils/logging/custom.logger.ts), so one LOG_LEVEL applies to both:
 *   LOG_LEVEL        most detailed level to output (a single level means it and all more severe ones), or a
 *                    comma-separated list of exactly the levels to output, e.g. error,warn,info. Default log.
 *                    The server's levels fatal and verbose are accepted here and have no messages.
 *   LOG_CONTEXTS     comma-separated areas (and server class names) whose debug messages LOG_LEVEL=debug enables;
 *                    empty: all. Does not restrict error, warn, info and log.
 *   LOG_FILE         file that every message output here is appended to as well (default nestjs-app.log, relative to
 *                    the working directory); empty: console only. Not written in jest runs.
 *   LOG_FILE_MAX_MB  beyond this size the file is renamed to <LOG_FILE>.1 and a new one is started. Default 10.
 *
 * Debug output of an area is enabled by either of:
 *   TEST_DEBUG=1 | all        → all areas      (set by ./testAll.sh --debug)
 *   TEST_DEBUG=db             → only the listed areas (./testAll.sh --debug=db)
 *   LOG_LEVEL contains debug  → the areas of LOG_CONTEXTS, or all areas if LOG_CONTEXTS is empty
 *
 * Inside the API server (the CRUD helpers of utils/db/base run there too) messages go to the server's logger instead,
 * with the area as context (e.g. DEBUG [db] ...), and follow its LOG_LEVEL / LOG_CONTEXTS; TEST_DEBUG has no effect there.
 *
 * Areas in use:
 *   db        utils/db/base, utils/db/commands   (CRUD and table helpers, DB command scripts)
 *
 * Don't call console.log / warn / error directly in utils/: that output would bypass LOG_LEVEL and LOG_FILE.
 * Exceptions are command line tools whose stdout is their result for other programs
 * (utils/auth/create-access-token.ts, utils/encryption/encryption.service.ts).
 */
import * as fs from 'fs';
import * as path from 'path';
import * as util from 'util';
import { config } from '@dotenvx/dotenvx';
import { AppLogLevel, CustomLogger, parseLogLevels } from './custom.logger';

export type LogLevel = 'error' | 'warn' | 'info' | 'log' | 'debug';

const DEFAULT_LOG_FILE = 'nestjs-app.log';
const DEFAULT_LOG_FILE_MAX_MB = 10;

// .env of the project root (scripts run from there), without dotenvx's console output; set variables are kept
const ENV_FILE = path.resolve('.env');
if (fs.existsSync(ENV_FILE)) {
  config({ path: ENV_FILE, quiet: true });
}

export interface AreaLoggingSettings {
  levels: Set<AppLogLevel>;
  /** Areas with debug output by LOG_LEVEL=debug; empty: all areas */
  contexts: Set<string>;
  /** Areas of TEST_DEBUG; contains 'all' for TEST_DEBUG=1 | all */
  testDebugAreas: Set<string>;
  /** Absolute path of the log file, empty: no file */
  file: string;
  maxBytes: number;
}

function commaList(value: string | undefined): string[] {
  return (value ?? '')
    .toLowerCase()
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);
}

/**
 * Logging settings of the utils/ code from environment variables (exported for tests)
 */
export function areaLoggingSettingsFromEnv(env: NodeJS.ProcessEnv): AreaLoggingSettings {
  const file = env.LOG_FILE ?? DEFAULT_LOG_FILE;
  const maxMb = Number(env.LOG_FILE_MAX_MB || DEFAULT_LOG_FILE_MAX_MB);
  if (!(maxMb > 0)) {
    throw new Error(`LOG_FILE_MAX_MB must be a positive number, got "${env.LOG_FILE_MAX_MB}"`);
  }
  return {
    levels: new Set(parseLogLevels(env.LOG_LEVEL)),
    contexts: new Set(commaList(env.LOG_CONTEXTS)),
    testDebugAreas: new Set(commaList(env.TEST_DEBUG).map((area) => (area === '1' ? 'all' : area))),
    // jest runs (unit and e2e tests) don't write the application's log file
    file: file.trim() && !env.JEST_WORKER_ID ? path.resolve(file.trim()) : '',
    maxBytes: maxMb * 1024 * 1024,
  };
}

const settings = areaLoggingSettingsFromEnv(process.env);

export function isDebugEnabled(area: string, current: AreaLoggingSettings = settings): boolean {
  const name = area.toLowerCase();
  if (current.testDebugAreas.has('all') || current.testDebugAreas.has(name)) {
    return true;
  }
  return current.levels.has('debug') && (current.contexts.size === 0 || current.contexts.has(name));
}

export function isEnabled(level: LogLevel, area: string, current: AreaLoggingSettings = settings): boolean {
  return level === 'debug' ? isDebugEnabled(area, current) : current.levels.has(level);
}

/**
 * Appends a line to LOG_FILE, in the format of the server's lines; renames the file to <LOG_FILE>.1 first if it has
 * grown beyond LOG_FILE_MAX_MB. Failures are ignored: logging must never stop a script.
 */
function writeToFile(level: LogLevel, area: string, text: string): void {
  if (!settings.file || !text.trim()) {
    return;
  }
  try {
    if (fs.existsSync(settings.file) && fs.statSync(settings.file).size >= settings.maxBytes) {
      fs.renameSync(settings.file, `${settings.file}.1`);
    }
  } catch {
    // e.g. rotated by the server at the same moment
  }
  try {
    fs.mkdirSync(path.dirname(settings.file), { recursive: true });
    fs.appendFileSync(settings.file, `${new Date().toISOString()} ${level.toUpperCase().padStart(7)} [${area}] ${text}\n`);
  } catch {
    // ignore, see above
  }
}

const CONSOLE: Record<LogLevel, (...args: unknown[]) => void> = {
  error: (...args) => console.error(...args),
  warn: (...args) => console.warn(...args),
  info: (...args) => console.log(...args),
  log: (...args) => console.log(...args),
  debug: (...args) => console.log(...args),
};

// Leading and trailing line breaks (blank lines around a script's banners) are for the console only
function lineText(args: unknown[]): string {
  return util.format(...args).replace(/^\n+|\n+$/g, '');
}

function output(level: LogLevel, area: string, args: unknown[]): void {
  const server = CustomLogger.active;
  if (server) {
    // Inside the API server: its logger filters, prints and writes the file
    server[level](lineText(args), area);
    return;
  }
  if (!isEnabled(level, area)) {
    return;
  }
  // info is the output a script shows its user, so it comes without the area prefix (the log file has it)
  if (level === 'info') {
    CONSOLE.info(...args);
  } else {
    CONSOLE[level](`[${area}]`, ...args);
  }
  writeToFile(level, area, lineText(args));
}

export interface AreaLogger {
  error: (...args: unknown[]) => void;
  warn: (...args: unknown[]) => void;
  info: (...args: unknown[]) => void;
  log: (...args: unknown[]) => void;
  debug: (...args: unknown[]) => void;
}

/**
 * Logger of an area with the levels error, warn, info, log and debug, filtered by LOG_LEVEL (debug: see isDebugEnabled)
 */
export function logger(area: string): AreaLogger {
  return {
    error: (...args) => output('error', area, args),
    warn: (...args) => output('warn', area, args),
    info: (...args) => output('info', area, args),
    log: (...args) => output('log', area, args),
    debug: (...args) => output('debug', area, args),
  };
}

/**
 * Debug output of an area: logger(area).debug
 */
export function debugLog(area: string): (...args: unknown[]) => void {
  return (...args: unknown[]) => output('debug', area, args);
}
