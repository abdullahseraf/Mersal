import dotenv from 'dotenv';

dotenv.config();

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable ${name}. See .env.example.`);
  }
  return value;
}

const WEAK_SECRETS = new Set(['mersal-dev-secret-change-in-production', 'changeme', 'secret']);

const jwtSecret = required('JWT_SECRET');
if (jwtSecret.length < 32 || WEAK_SECRETS.has(jwtSecret)) {
  throw new Error('JWT_SECRET must be a random string of at least 32 characters.');
}

const adminPasswordHash = required('ADMIN_PASSWORD_HASH');
const hashParts = adminPasswordHash.split('$');
if (
  hashParts.length !== 3 ||
  hashParts[0] !== 'scrypt' ||
  Buffer.from(hashParts[1], 'base64').length < 16 ||
  Buffer.from(hashParts[2], 'base64').length < 32
) {
  throw new Error('ADMIN_PASSWORD_HASH must be a valid scrypt hash generated with `npm run hash-password`.');
}

export const env = {
  port: Number(process.env.PORT ?? 4000),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  isProduction: process.env.NODE_ENV === 'production',
  jwtSecret,
  adminEmail: required('ADMIN_EMAIL'),
  adminPasswordHash,
  // Comma-separated list of browser origins allowed by CORS (e.g. the admin panel).
  // Empty = no cross-origin browser access. Mobile apps do not need CORS.
  corsOrigins: (process.env.CORS_ORIGINS ?? '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
  // Number of reverse-proxy hops in front of the app (needed for correct client IPs / rate limits).
  trustProxy: Number(process.env.TRUST_PROXY ?? 0),
  databaseUrl: (() => {
    const url = required('DATABASE_URL');
    if (!url.startsWith('postgresql://') && !url.startsWith('postgres://')) {
      throw new Error('DATABASE_URL must be a valid PostgreSQL connection string (postgresql://...)');
    }
    return url;
  })(),
  sms: {
    provider: (process.env.SMS_PROVIDER ?? 'console') as 'console' | 'twilio' | 'webhook',
    allowConsoleInProd: process.env.ALLOW_CONSOLE_SMS === 'true',
    twilioAccountSid: process.env.TWILIO_ACCOUNT_SID ?? '',
    twilioAuthToken: process.env.TWILIO_AUTH_TOKEN ?? '',
    twilioFromNumber: process.env.TWILIO_FROM_NUMBER ?? '',
    webhookUrl: process.env.SMS_WEBHOOK_URL ?? '',
    webhookToken: process.env.SMS_WEBHOOK_TOKEN ?? '',
  },
};
