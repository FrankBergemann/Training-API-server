import { Module } from '@nestjs/common';
import { StaffService } from './staff.service';
import { EncryptionService } from '../../../utils/encryption/encryption.service';

@Module({
  providers: [StaffService, EncryptionService],
  exports: [StaffService]
})
export class StaffModule {}
