import { Injectable } from '@nestjs/common';
import { jwtConstants } from '../constants';
import { StaffDto } from './staffDto';
import { EncryptionService } from '../../../utils/encryption/encryption.service';
import { AppLogger } from '../../../utils/logging/custom.logger';

@Injectable()
export class StaffService {

  private readonly logger = new AppLogger(StaffService.name);
  private staffList: StaffDto[];

  constructor(private encryptionService: EncryptionService) {
    const staffname = this.encryptionService.decrypt(jwtConstants.API_USER);
    const password = this.encryptionService.decrypt(jwtConstants.API_PASSWORD);
    // A wrong SECRET_KEY decrypts to an empty string, which must not become a valid login
    if (!staffname || !password) {
      throw new Error('API_USER or API_PASSWORD cannot be decrypted with SECRET_KEY');
    }
    // staffId 2 is kept from earlier versions, existing tokens like API_ACCESS_TOKEN in .env carry sub: 2
    this.staffList = [{ staffId: 2, staffname, password }];
  }

  async findOne(staffname: string): Promise<StaffDto | undefined> {
    const staff = this.staffList.find(staff => staff.staffname === staffname);
    // The name itself is a credential (API_USER): not logged
    this.logger.debug(`Staff lookup: ${staff ? `found staff ${staff.staffId}` : 'not found'}`);
    return staff;
    }
}
