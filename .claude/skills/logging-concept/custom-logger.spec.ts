import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { Logger } from '@nestjs/common';
import { AppLogger, CustomLogger, loggingSettingsFromEnv, parseLogLevels } from '../../utils/logging/custom.logger';

describe('CustomLogger', () => {
  let dir: string;
  let file: string;
  const loggers: CustomLogger[] = [];

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'custom-logger-'));
    file = path.join(dir, 'app.log');
    // console output is not under test
    jest.spyOn(process.stdout, 'write').mockImplementation(() => true);
    jest.spyOn(process.stderr, 'write').mockImplementation(() => true);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    loggers.forEach((logger) => logger.close());
    loggers.length = 0;
    fs.rmSync(dir, { recursive: true, force: true });
  });

  function createLogger(env: NodeJS.ProcessEnv): CustomLogger {
    const logger = new CustomLogger(loggingSettingsFromEnv({ LOG_FILE: file, ...env }));
    loggers.push(logger);
    return logger;
  }

  // The file is written asynchronously: wait until the stream has flushed
  async function fileContent(logger: CustomLogger): Promise<string> {
    await new Promise<void>((resolve) => {
      const stream = (logger as unknown as { stream?: fs.WriteStream }).stream;
      if (!stream) return resolve();
      stream.write('', () => resolve());
    });
    return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  }

  describe('parseLogLevels', () => {
    it('defaults to log and the more severe levels', () => {
      expect(parseLogLevels(undefined)).toEqual(['fatal', 'error', 'warn', 'info', 'log']);
    });

    it('treats a single level as a threshold', () => {
      expect(parseLogLevels('warn')).toEqual(['fatal', 'error', 'warn']);
      expect(parseLogLevels('info')).toEqual(['fatal', 'error', 'warn', 'info']);
      expect(parseLogLevels('DEBUG')).toEqual(['fatal', 'error', 'warn', 'info', 'log', 'debug']);
    });

    it('takes a list of levels as it is', () => {
      expect(parseLogLevels('error, debug')).toEqual(['error', 'debug']);
    });

    it('rejects unknown levels', () => {
      expect(() => parseLogLevels('trace')).toThrow('unknown level trace');
    });
  });

  it('writes level and context to the file', async () => {
    const logger = createLogger({});
    logger.log('Product 7 deleted', 'ProductsController');
    expect(await fileContent(logger)).toMatch(/^\S+Z {5}LOG \[ProductsController] Product 7 deleted\n$/);
  });

  it('writes info messages, and leaves out log messages with LOG_LEVEL=error,warn,info', async () => {
    const logger = createLogger({ LOG_LEVEL: 'error,warn,info' });
    logger.info('User Alice created', 'UsersController');
    logger.log('Mapped {/users, GET} route', 'RouterExplorer');
    const content = await fileContent(logger);
    expect(content).toMatch(/^\S+Z {4}INFO \[UsersController] User Alice created\n$/);
  });

  it('leaves out info messages without info in LOG_LEVEL', async () => {
    const logger = createLogger({ LOG_LEVEL: 'error,warn' });
    logger.info('User Alice created', 'UsersController');
    expect(await fileContent(logger)).toBe('');
  });

  it('AppLogger.info reaches CustomLogger.info with the class as context', async () => {
    const logger = createLogger({ LOG_LEVEL: 'info' });
    Logger.overrideLogger(logger);
    try {
      new AppLogger('ProductsController').info('Delete product 7');
      expect(await fileContent(logger)).toContain('INFO [ProductsController] Delete product 7');
    } finally {
      Logger.overrideLogger(false);
    }
  });

  it('AppLogger.info falls back to log behind a logger without info', () => {
    const target = { log: jest.fn(), error: jest.fn(), warn: jest.fn() };
    Logger.overrideLogger(target);
    try {
      new AppLogger('UsersController').info('Delete user Bob');
      expect(target.log).toHaveBeenCalledWith('Delete user Bob', 'UsersController');
    } finally {
      Logger.overrideLogger(false);
    }
  });

  it('leaves out debug messages by default', async () => {
    const logger = createLogger({});
    logger.debug('details', 'ProductsService');
    expect(await fileContent(logger)).toBe('');
  });

  it('outputs debug messages only of the contexts in LOG_CONTEXTS', async () => {
    const logger = createLogger({ LOG_LEVEL: 'debug', LOG_CONTEXTS: 'ProductsService' });
    logger.debug('wanted', 'ProductsService');
    logger.debug('unwanted', 'UsersService');
    logger.warn('always', 'UsersService');
    const content = await fileContent(logger);
    expect(content).toContain('wanted');
    expect(content).not.toContain('unwanted');
    expect(content).toContain('always');
  });

  it('writes the stack trace of an error', async () => {
    const logger = createLogger({});
    const error = new Error('boom');
    logger.error('Request failed', error.stack, 'HttpExceptionFilter');
    const content = await fileContent(logger);
    expect(content).toContain('ERROR [HttpExceptionFilter] Request failed');
    expect(content).toContain('Error: boom\n    at ');
  });

  it('renames an oversized file at startup', async () => {
    fs.writeFileSync(file, 'x'.repeat(2 * 1024 * 1024));
    const logger = createLogger({ LOG_FILE_MAX_MB: '1' });
    logger.log('fresh start');
    expect(fs.statSync(`${file}.1`).size).toBe(2 * 1024 * 1024);
    expect(await fileContent(logger)).toContain('fresh start');
  });

  it('starts a new file when the file grows beyond LOG_FILE_MAX_MB while running', async () => {
    // about 100 bytes
    const logger = createLogger({ LOG_FILE_MAX_MB: '0.0001' });
    logger.log('first line, long enough to exceed the limit together with the timestamp and level', 'Test');
    logger.log('second line', 'Test');
    expect(await fileContent(logger)).toContain('second line');
    expect(fs.readFileSync(`${file}.1`, 'utf8')).toContain('first line');
  });

  it('writes no file when LOG_FILE is empty', () => {
    const logger = createLogger({ LOG_FILE: '' });
    logger.log('console only');
    expect(logger.file).toBeUndefined();
    expect(fs.readdirSync(dir)).toEqual([]);
  });
});
