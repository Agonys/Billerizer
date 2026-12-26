import { ConfigService } from '@nestjs/config';
import { parseAllowedEmails } from './allowed-emails.js';

export interface AuthSettings {
  /** Where the browser reaches the app, such as http://localhost:3000. */
  appUrl: string;
  secret: string;
  googleClientId: string;
  googleClientSecret: string;
  /** Lower-case addresses of the people who may sign in. */
  allowedEmails: ReadonlySet<string>;
}

const MIN_SECRET_LENGTH = 32;

export function readAuthSettings(config: ConfigService): AuthSettings {
  const read = (name: string) => {
    const value = config.get<string>(name);
    if (!value) throw new Error(`Missing ${name}`);
    return value;
  };

  const secret = read('AUTH_SECRET');
  if (secret.length < MIN_SECRET_LENGTH) {
    throw new Error(
      `AUTH_SECRET needs at least ${MIN_SECRET_LENGTH} characters`,
    );
  }

  return {
    // The origin only: it is compared with the Origin header.
    appUrl: new URL(read('APP_URL')).origin,
    secret,
    googleClientId: read('GOOGLE_CLIENT_ID'),
    googleClientSecret: read('GOOGLE_CLIENT_SECRET'),
    allowedEmails: parseAllowedEmails(read('ALLOWED_EMAILS')),
  };
}
