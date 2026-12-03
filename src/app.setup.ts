import { INestApplication, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, OpenAPIObject, SwaggerModule } from '@nestjs/swagger';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { JsonPrimitiveInterceptor } from './common/interceptors/json-primitive.interceptor';

/**
 * Settings shared by main.ts and the e2e tests, so both run the API the same way
 */
export function configureApp(app: INestApplication): void {
  // Reject request bodies that don't match the DTOs or carry unknown properties
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));

  // Error bodies always match ErrorResponseDto (statusCode, message, error)
  app.useGlobalFilters(new HttpExceptionFilter());

  // Numbers and booleans like GET /users/count -> 3 are sent as application/json, as the spec documents
  app.useGlobalInterceptors(new JsonPrimitiveInterceptor());

  // Swagger UI at /api, OpenAPI spec at /api-json
  SwaggerModule.setup('api', app, () => createOpenApiDocument(app));
}

export function createOpenApiDocument(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle('Supermarket API')
    .setDescription('CRUD endpoints for the users, products and purchases tables of the supermarket db')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  return SwaggerModule.createDocument(app, config);
}
