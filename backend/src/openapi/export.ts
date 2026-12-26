// Writes the API contract that the frontend types are generated from.
// Must run from the build output: the Swagger compiler plugin only runs there.
import { randomBytes } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { NestFactory } from '@nestjs/core';
import { configureApp } from '../app.setup.js';
import { createOpenApiDocument } from './document.js';

// Nothing connects or signs in here, so any well-formed values will do.
process.env.DATABASE_URL ??= 'postgresql://unused@localhost:5432/unused';
process.env.APP_URL ||= 'http://localhost:3000';
process.env.AUTH_SECRET ||= randomBytes(32).toString('base64');
process.env.GOOGLE_CLIENT_ID ||= 'unused';
process.env.GOOGLE_CLIENT_SECRET ||= 'unused';
process.env.ALLOWED_EMAILS ||= 'unused@example.com';

// Imported after the lines above, because the module reads the environment.
const { AppModule } = await import('../app.module.js');
const app = await NestFactory.create(AppModule, { logger: ['error'] });
configureApp(app);

await writeFile(
  join(import.meta.dirname, '../../../packages/api-client/openapi.json'),
  `${JSON.stringify(createOpenApiDocument(app), null, 2)}\n`,
);
await app.close();
