import { Injectable } from '@nestjs/common';
import { jwtConstants } from '../constants';
import { StaffDto } from './staffDto';
import { EncryptionService } from '../../../utils/encryption/encryption.service';
import { CustomLogger } from '../../../utils/logging/custom.logger'

@Injectable()
export class StaffService {

  private staffList: StaffDto[];

  constructor(private encryptionService: EncryptionService, private logger: CustomLogger) {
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
    this.logger.log('StaffService findOne called with staffname:' + staffname)
    return this.staffList.find(staff => staff.staffname === staffname);
    }
}
