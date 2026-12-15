import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common';
import { Response } from 'express';
import { STATUS_CODES } from 'http';
import { ErrorResponseDto } from '../dto/error-response.dto';
import { AppLogger } from '../../../utils/logging/custom.logger';

/**
 * Sends every error as ErrorResponseDto.
 * Nest leaves out the "error" field for exceptions created without a message,
 * e.g. new UnauthorizedException() gives {"message":"Unauthorized","statusCode":401}.
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new AppLogger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();

    let statusCode: number = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | string[] = 'Internal server error';
    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const body = exception.getResponse();
      message = typeof body === 'string' ? body : ((body as { message?: string | string[] }).message ?? exception.message);
    } else {
      if (exception instanceof Error) {
        this.logger.error(`Unhandled ${exception.name}: ${exception.message}`, exception.stack);
      } else {
        this.logger.error(`Unhandled exception: ${String(exception)}`);
      }
    }

    const errorResponse: ErrorResponseDto = {
      statusCode,
      message,
      error: STATUS_CODES[statusCode] ?? 'Error',
    };
    response.status(statusCode).json(errorResponse);
  }
}
