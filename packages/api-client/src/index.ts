import createClient, { type ClientOptions } from 'openapi-fetch';
import type { components, paths } from './schema.ts';

export type { paths };

/** Every request and response type, by name: `Schemas['AccountResponse']`. */
export type Schemas = components['schemas'];

export const createApiClient = (options?: ClientOptions) =>
  createClient<paths>(options);
