/* eslint-disable prettier/prettier */
import { Module } from '@nestjs/common';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { CustomLogger } from '../../utils/logging/custom.logger'

@Module({
 controllers: [UsersController],
 providers: [UsersService, CustomLogger]
})
export class UsersModule {}
