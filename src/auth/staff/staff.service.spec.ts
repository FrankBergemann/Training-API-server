import { Test, TestingModule } from '@nestjs/testing';
import { StaffService } from './staff.service';
import { jwtConstants } from '../constants';
import { EncryptionService } from '../../../utils/encryption/encryption.service';
import { CustomLogger } from '../../../utils/logging/custom.logger';

describe('StaffService', () => {
  const mockLogger = { log: jest.fn() };

  async function createService(decrypt: (data: string) => string): Promise<StaffService> {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        StaffService,
        { provide: EncryptionService, useValue: { decrypt } },
        { provide: CustomLogger, useValue: mockLogger },
      ],
    }).compile();
    return module.get<StaffService>(StaffService);
  }

  it('finds the staff user configured in API_USER / API_PASSWORD', async () => {
    const service = await createService((data) => `decrypted(${data})`);
    await expect(service.findOne(`decrypted(${jwtConstants.API_USER})`)).resolves.toEqual({
      staffId: 2,
      staffname: `decrypted(${jwtConstants.API_USER})`,
      password: `decrypted(${jwtConstants.API_PASSWORD})`,
    });
  });

  it('knows no other staff user', async () => {
    const service = await createService((data) => `decrypted(${data})`);
    await expect(service.findOne('nobody')).resolves.toBeUndefined();
  });

  it('refuses to start when the credentials cannot be decrypted', async () => {
    // EncryptionService.decrypt returns an empty string for a wrong SECRET_KEY
    await expect(createService(() => '')).rejects.toThrow('cannot be decrypted');
  });
});
