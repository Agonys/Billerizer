// Writes the API contract that the frontend types are generated from.
// Must run from the build output: the Swagger compiler plugin only runs there.
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { NestFactory } from '@nestjs/core';
import { configureApp } from '../app.setup.js';
import { createOpenApiDocument } from './document.js';

// No query runs, so any well-formed URL will do.
process.env.DATABASE_URL ??= 'postgresql://unused@localhost:5432/unused';

// Imported after the line above, because the module reads the environment.
const { AppModule } = await import('../app.module.js');
const app = await NestFactory.create(AppModule, { logger: ['error'] });
configureApp(app);

await writeFile(
  join(import.meta.dirname, '../../../packages/api-client/openapi.json'),
  `${JSON.stringify(createOpenApiDocument(app), null, 2)}\n`,
);
await app.close();
