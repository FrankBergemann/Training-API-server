import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Response } from 'express';
import { Observable, map } from 'rxjs';

/**
 * Sends bare numbers, booleans and strings as application/json.
 * Nest passes them to Express' res.send(), which answers with text/html,
 * although the OpenAPI spec documents them as application/json (e.g. GET /users/count -> 3).
 */
@Injectable()
export class JsonPrimitiveInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next.handle().pipe(
      map((data) => {
        if (typeof data !== 'number' && typeof data !== 'boolean' && typeof data !== 'string') {
          return data;
        }
        // res.send() keeps a Content-Type that is already set
        context.switchToHttp().getResponse<Response>().type('application/json');
        // 3 and true are already valid JSON, a string needs quotes
        return typeof data === 'string' ? JSON.stringify(data) : String(data);
      }),
    );
  }
}
