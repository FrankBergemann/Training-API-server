
import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { AppLogger } from '../../utils/logging/custom.logger';
import { JwtService } from '@nestjs/jwt';
import { jwtConstants, jwtSettings } from './constants';
import { Request } from 'express';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from './decorators/public.decorator';

@Injectable()
export class AuthGuard implements CanActivate {
  private readonly logger = new AppLogger(AuthGuard.name);

  constructor(private jwtService: JwtService, private reflector: Reflector) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      // 💡 See this condition
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const token = this.extractTokenFromHeader(request);
    if (!token) {
      this.logger.warn(`Rejected ${request.method} ${request.url}: no bearer token`);
      throw new UnauthorizedException();
    }
    try {
      // Key, algorithm, issuer and audience are fixed here, the token's own header is never trusted.
      // exp and nbf are checked against the server clock without tolerance.
      const payload = await this.jwtService.verifyAsync(token, {
        secret: jwtConstants.secret_key,
        algorithms: [jwtSettings.algorithm],
        issuer: jwtSettings.issuer,
        audience: jwtSettings.audience,
        maxAge: jwtSettings.maxExpiresIn,
      });
      // 💡 We're assigning the payload to the request object here
      // so that we can access it in our route handlers
      request['user'] = payload;
    } catch (error) {
      // The client only gets a generic 401, the reason (expired, bad signature, wrong audience, ...) is logged for operators
      const reason = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
      this.logger.warn(`Rejected ${request.method} ${request.url}: ${reason}`);
      throw new UnauthorizedException();
    }
    return true;
  }

  private extractTokenFromHeader(request: Request): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    return type === 'Bearer' ? token : undefined;
  }
}
