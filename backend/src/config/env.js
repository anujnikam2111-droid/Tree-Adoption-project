import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { z } from 'zod';

export const BACKEND_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
dotenv.config({ path: path.join(BACKEND_ROOT, '.env') });

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  CORS_ORIGINS: z.string().default('http://localhost:3000,http://localhost:3001,http://localhost:5173'),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(120),
  FIREBASE_SERVICE_ACCOUNT_PATH: z.string().default(''),
  FIREBASE_PROJECT_ID: z.string().default('greenroot-f25c8'),
  TELEMETRY_MAX_SKEW_SECONDS: z.coerce.number().int().positive().default(300),
  DEVICE_ONLINE_INTERVAL_MULTIPLIER: z.coerce.number().positive().default(2.5),
  DEVICE_OFFLINE_INTERVAL_MULTIPLIER: z.coerce.number().positive().default(5),
  ADMIN_EMAILS: z.string().default(''),
});

const parsed = EnvSchema.safeParse(process.env);
if (!parsed.success) {
  throw new Error(`Invalid environment configuration: ${parsed.error.issues.map((issue) => issue.message).join('; ')}`);
}

export const ENV = parsed.data;
export const ALLOWED_ORIGINS = new Set(
  ENV.CORS_ORIGINS.split(',').map((origin) => origin.trim()).filter(Boolean)
);
