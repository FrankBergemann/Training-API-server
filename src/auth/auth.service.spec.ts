import { Test, TestingModule } from '@nestjs/testing';
import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { StaffService } from './staff/staff.service';
import { EncryptionService } from '../../utils/encryption/encryption.service';
import { CustomLogger } from '../../utils/logging/custom.logger';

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
  const mockLogger = { log: jest.fn(), debug: jest.fn(), error: jest.fn() };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: StaffService, useValue: mockStaffService },
        { provide: JwtService, useValue: mockJwtService },
        { provide: EncryptionService, useValue: mockEncryptionService },
        { provide: CustomLogger, useValue: mockLogger },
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

  it('never logs the password', async () => {
    await service.signIn('enc:staff', 'enc:secret').catch(() => undefined);
    await service.signIn('enc:staff', 'enc:wrong').catch(() => undefined);
    const logged = JSON.stringify([mockLogger.log.mock.calls, mockLogger.debug.mock.calls, mockLogger.error.mock.calls]);
    expect(logged).not.toContain('secret');
    expect(logged).not.toContain('wrong');
  });
});
