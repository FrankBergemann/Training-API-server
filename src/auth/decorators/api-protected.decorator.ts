import { applyDecorators } from '@nestjs/common';
import { ApiBearerAuth, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { ErrorResponseDto } from '../../common/dto/error-response.dto';

// Documents that a route needs the bearer token checked by the global AuthGuard
export const ApiProtected = () => applyDecorators(
  ApiBearerAuth(),
  ApiUnauthorizedResponse({ type: ErrorResponseDto, description: 'Missing or invalid bearer token' }),
);
