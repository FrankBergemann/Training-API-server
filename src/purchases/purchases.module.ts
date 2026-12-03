import { Module } from '@nestjs/common';
import { PurchasesController } from './purchases.controller';
import { PurchasesService } from './purchases.service';
import { CustomLogger } from '../../utils/logging/custom.logger'

@Module({
 controllers: [PurchasesController],
 providers: [PurchasesService, CustomLogger]
})
export class PurchasesModule {}
