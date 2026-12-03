import { Module } from '@nestjs/common';
import { StaffService } from './staff.service';
import { EncryptionService } from '../../../utils/encryption/encryption.service';
import { CustomLogger } from '../../../utils/logging/custom.logger';

@Module({
  providers: [StaffService, EncryptionService, CustomLogger],
  exports: [StaffService]
})
export class StaffModule {}
