import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { StaffModule } from './staff/staff.module';
import { StaffService } from './staff/staff.service';
import { JwtModule } from '@nestjs/jwt';
import { jwtConstants, jwtSettings } from './constants';
import { EncryptionService } from '../../utils/encryption/encryption.service';
import { AuthGuard } from './auth.guard';
import { CustomLogger } from '../../utils/logging/custom.logger';

@Module({
  imports: [StaffModule
    ,
    JwtModule.register({
      global: true,
      secret: jwtConstants.secret_key,
      signOptions: {
        algorithm: jwtSettings.algorithm,
        issuer: jwtSettings.issuer,
        audience: jwtSettings.audience,
        expiresIn: jwtSettings.loginExpiresIn,
      },
    })
    ],
  controllers: [AuthController],
  providers: [AuthService, 
    StaffService, 
    EncryptionService, 
    {
      provide: APP_GUARD,
      useClass: AuthGuard,
    },
    CustomLogger
  ],
  exports: [AuthService, EncryptionService]
})
export class AuthModule {}
