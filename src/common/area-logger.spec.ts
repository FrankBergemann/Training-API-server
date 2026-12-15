import { CustomLogger, loggingSettingsFromEnv } from '../../utils/logging/custom.logger';
import { areaLoggingSettingsFromEnv, isDebugEnabled, isEnabled, logger } from '../../utils/logging/debug';

describe('area logger of utils/ (utils/logging/debug.ts)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    CustomLogger.active?.close();
    CustomLogger.active = undefined;
  });

  describe('settings', () => {
    it('shares LOG_LEVEL with the server, including info', () => {
      const settings = areaLoggingSettingsFromEnv({ LOG_LEVEL: 'error,warn,info' });
      expect(isEnabled('info', 'db', settings)).toBe(true);
      expect(isEnabled('log', 'db', settings)).toBe(false);
      expect(isEnabled('debug', 'db', settings)).toBe(false);
    });

    it('accepts the server-only levels fatal and verbose', () => {
      expect(() => areaLoggingSettingsFromEnv({ LOG_LEVEL: 'fatal,error,verbose' })).not.toThrow();
    });

    it('enables debug by TEST_DEBUG, or by LOG_LEVEL=debug for the areas of LOG_CONTEXTS', () => {
      expect(isDebugEnabled('db', areaLoggingSettingsFromEnv({ TEST_DEBUG: 'db' }))).toBe(true);
      expect(isDebugEnabled('db', areaLoggingSettingsFromEnv({ TEST_DEBUG: '1' }))).toBe(true);
      expect(isDebugEnabled('db', areaLoggingSettingsFromEnv({ TEST_DEBUG: 'api' }))).toBe(false);
      expect(isDebugEnabled('db', areaLoggingSettingsFromEnv({ LOG_LEVEL: 'debug', LOG_CONTEXTS: 'db' }))).toBe(true);
      expect(isDebugEnabled('db', areaLoggingSettingsFromEnv({ LOG_LEVEL: 'debug', LOG_CONTEXTS: 'api' }))).toBe(false);
    });

    it('writes no log file in jest runs', () => {
      expect(areaLoggingSettingsFromEnv({ JEST_WORKER_ID: '1', LOG_FILE: 'x.log' }).file).toBe('');
    });
  });

  it('forwards to the server logger, with the area as context, when it runs inside the server', () => {
    const server = new CustomLogger(loggingSettingsFromEnv({ LOG_FILE: '' }));
    const info = jest.spyOn(server, 'info').mockImplementation(() => undefined);
    const error = jest.spyOn(server, 'error').mockImplementation(() => undefined);
    logger('db').info('\nFound', 6, 'table(s)\n');
    logger('db').error('✗ Error creating user:', 'duplicate key');
    expect(info).toHaveBeenCalledWith('Found 6 table(s)', 'db');
    expect(error).toHaveBeenCalledWith('✗ Error creating user: duplicate key', 'db');
  });
});
