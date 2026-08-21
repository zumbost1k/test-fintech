import 'module-alias/register';

import { ConsoleLogger, Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { join } from 'node:path';

import { AppModule } from '@/app.module';
import { getErrorMessage, getErrorStack } from '@/common/utils/error.util';
import type { AppEnvironment } from '@/config/environment.types';

const startApplication = async (): Promise<void> => {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: new ConsoleLogger({ json: true, timestamp: true }),
  });
  const config = app.get<ConfigService<AppEnvironment, true>>(ConfigService);

  app.use(helmet());
  app.useStaticAssets(join(process.cwd(), 'public'), { index: 'index.html' });
  app.useGlobalPipes(
    new ValidationPipe({
      forbidNonWhitelisted: true,
      transform: true,
      whitelist: true,
    }),
  );
  app.enableShutdownHooks();

  if (config.get('NODE_ENV', { infer: true }) !== 'production') {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('Program Capacity Service')
      .setDescription('Financing program capacity, invoice reservation, and reconciliation API')
      .setVersion('1.0')
      .addBearerAuth()
      .build();
    SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, swaggerConfig));
  }

  await app.listen(config.get('PORT', { infer: true }), '0.0.0.0');
};

const bootstrap = async (): Promise<void> => {
  try {
    await startApplication();
  } catch (error: unknown) {
    const logger = new Logger('Bootstrap');
    logger.error(`Application startup failed: ${getErrorMessage(error)}`, getErrorStack(error));
    process.exitCode = 1;
  }
};

void bootstrap();
