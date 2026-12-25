import { INestApplication, ValidationPipe } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { DatabaseErrorFilter } from './database/database-error.filter.js';

/** Global settings shared by the server and the e2e tests. */
export function configureApp(app: INestApplication) {
  const { httpAdapter } = app.get(HttpAdapterHost);

  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new DatabaseErrorFilter(httpAdapter));
  app.enableShutdownHooks();
}
