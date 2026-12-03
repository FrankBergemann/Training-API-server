import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureApp } from './app.setup';
import { CustomLogger } from '../utils/logging/custom.logger';
declare const module: any;

async function bootstrap() {
    const app = await NestFactory.create(AppModule, {
    logger: new CustomLogger() 
  });
  configureApp(app);
  await app.listen(process.env.PORT ?? 3030);

    if (module.hot) {
    module.hot.accept();
    module.hot.dispose(() => app.close());
  }
}
bootstrap();
