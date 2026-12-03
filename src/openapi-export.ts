import { NestFactory } from '@nestjs/core';
import { writeFileSync } from 'fs';
import { AppModule } from './app.module';
import { createOpenApiDocument } from './app.setup';

/**
 * Write the OpenAPI spec to a file without starting the server
 * Run with: npm run openapi:export [-- <output file>]   (default: openapi.json)
 * Runs from dist, because the @nestjs/swagger CLI plugin only adds its metadata during nest build
 */
async function exportOpenApi(): Promise<void> {
  const outputFile = process.argv[2] ?? 'openapi.json';
  const app = await NestFactory.create(AppModule, { logger: false });
  const document = createOpenApiDocument(app);
  writeFileSync(outputFile, JSON.stringify(document, null, 2) + '\n');
  await app.close();
  console.log(`✓ OpenAPI spec written to ${outputFile}`);
}

exportOpenApi();
