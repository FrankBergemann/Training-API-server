import { Get, Body, Controller, Post, HttpCode, HttpStatus, Request } from '@nestjs/common';
import { ApiBadRequestResponse, ApiOkResponse, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { Public } from './decorators/public.decorator';
import { ApiProtected } from './decorators/api-protected.decorator';
import { SignInDto } from './dto/sign-in.dto';
import { AccessTokenDto } from './dto/access-token.dto';
import { ProfileDto } from './dto/profile.dto';
import { ErrorResponseDto } from '../common/dto/error-response.dto';
import { AppLogger } from '../../utils/logging/custom.logger';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  private readonly logger = new AppLogger(AuthController.name);

  constructor(private authService: AuthService) {}

  @Public()
  @HttpCode(HttpStatus.OK)
  @Post('login')
  @ApiOkResponse({ type: AccessTokenDto })
  @ApiUnauthorizedResponse({ type: ErrorResponseDto, description: 'Invalid credentials' })
  @ApiBadRequestResponse({ type: ErrorResponseDto, description: 'staffname or password missing' })
  signIn(@Body() signInDto: SignInDto): Promise<AccessTokenDto> {
    // The staff name arrives encrypted and is a credential: not logged
    this.logger.debug('Sign-in requested');
    return this.authService.signIn(signInDto.staffname, signInDto.password);
  }

  // The global AuthGuard (APP_GUARD in auth.module.ts) has already checked the token and set req.user
  @Get('profile')
  @ApiProtected()
  @ApiOkResponse({ type: ProfileDto })
  getProfile(@Request() req: { user: ProfileDto }): ProfileDto {
    return req.user;
  }

}
