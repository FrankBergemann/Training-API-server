import { Test, TestingModule } from '@nestjs/testing';
import { Logger, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { StaffService } from './staff/staff.service';
import { EncryptionService } from '../../utils/encryption/encryption.service';
import { AppLogger } from '../../utils/logging/custom.logger';

describe('AuthService', () => {
  let service: AuthService;
  // "encrypted" values are prefixed with "enc:" so the mock can decrypt them
  const mockEncryptionService = {
    decrypt: jest.fn((data: string) => {
      if (!data.startsWith('enc:')) throw new Error('Malformed UTF-8 data');
      return data.slice('enc:'.length);
    }),
  };
  const mockStaffService = {
    findOne: jest.fn(async (name: string) =>
      name === 'staff' ? { staffId: 2, staffname: 'staff', password: 'secret' } : undefined),
  };
  const mockJwtService = { sign: jest.fn().mockReturnValue('token') };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: StaffService, useValue: mockStaffService },
        { provide: JwtService, useValue: mockJwtService },
        { provide: EncryptionService, useValue: mockEncryptionService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('returns an access token for valid credentials', async () => {
    await expect(service.signIn('enc:staff', 'enc:secret')).resolves.toEqual({ access_token: 'token' });
    expect(mockJwtService.sign).toHaveBeenCalledWith({ sub: 2, username: 'staff' });
  });

  it('rejects a wrong password', async () => {
    await expect(service.signIn('enc:staff', 'enc:wrong')).rejects.toThrow(UnauthorizedException);
  });

  it('rejects an unknown staff name', async () => {
    await expect(service.signIn('enc:nobody', 'enc:secret')).rejects.toThrow(UnauthorizedException);
  });

  it('rejects unencrypted credentials', async () => {
    await expect(service.signIn('staff', 'secret')).rejects.toThrow(UnauthorizedException);
  });

  describe('logging', () => {
    const levels = ['error', 'warn', 'log', 'debug', 'verbose'] as const;
    let spies: jest.SpyInstance[];
    let info: jest.SpyInstance;
    let warn: jest.SpyInstance;
    let error: jest.SpyInstance;

    beforeEach(() => {
      spies = levels.map((level) => jest.spyOn(Logger.prototype, level).mockImplementation(() => undefined));
      warn = spies[levels.indexOf('warn')];
      error = spies[levels.indexOf('error')];
      info = jest.spyOn(AppLogger.prototype, 'info').mockImplementation(() => undefined);
      spies.push(info);
    });

    afterEach(() => jest.restoreAllMocks());

    it('logs a successful sign-in at info, by staff id', async () => {
      await service.signIn('enc:staff', 'enc:secret');
      expect(info).toHaveBeenCalledWith('Staff 2 signed in');
    });

    it('logs a rejected sign-in as warn, not as error', async () => {
      await service.signIn('enc:staff', 'enc:wrong').catch(() => undefined);
      await service.signIn('staff', 'secret').catch(() => undefined);
      expect(warn).toHaveBeenCalledTimes(2);
      expect(warn).toHaveBeenCalledWith(expect.stringMatching(/^Sign-in rejected: /));
      expect(error).not.toHaveBeenCalled();
    });

    it('logs an unexpected failure as error with its stack', async () => {
      mockJwtService.sign.mockImplementationOnce(() => {
        throw new Error('signing failed');
      });
      await expect(service.signIn('enc:staff', 'enc:secret')).rejects.toThrow(UnauthorizedException);
      expect(error).toHaveBeenCalledWith('Sign-in failed: signing failed', expect.stringContaining('Error: signing failed'));
    });

    it('never logs the password or the credentials as sent', async () => {
      await service.signIn('enc:staff', 'enc:secret').catch(() => undefined);
      await service.signIn('enc:staff', 'enc:typo-Pa55').catch(() => undefined);
      const logged = JSON.stringify(spies.map((spy) => spy.mock.calls));
      expect(logged).not.toContain('secret');
      expect(logged).not.toContain('typo-Pa55');
      expect(logged).not.toContain('enc:');
    });
  });
});
