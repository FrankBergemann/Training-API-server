import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureApp } from './app.setup';
import { AppLogger, CustomLogger } from '../utils/logging/custom.logger';
declare const module: any;

async function bootstrap() {
  // Created here, not at module level: .env is read by the AppModule imports, so LOG_* settings are known by now
  const logger = new CustomLogger();
  const app = await NestFactory.create(AppModule, { logger });
  configureApp(app);
  const port = process.env.PORT ?? 3030;
  await app.listen(port);
  new AppLogger('Bootstrap').info(`Listening on port ${port}; logging: ${logger.describe()}`);

  if (module.hot) {
    module.hot.accept();
    module.hot.dispose(async () => {
      await app.close();
      logger.close();
    });
  }
}
bootstrap();
