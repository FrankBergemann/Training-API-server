import { Module } from '@nestjs/common';
import { ProductsController } from './products.controller';
import { ProductsService } from './products.service';
import { CustomLogger } from '../../utils/logging/custom.logger'

@Module({
 controllers: [ProductsController],
 providers: [ProductsService, CustomLogger]
})
export class ProductsModule {}
