import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ path: '../../.env', override: true });
dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_PORT: z.coerce.number().default(4000),
  CORS_ORIGIN: z.string().default('http://localhost:3000'),
  MONGODB_URI: z.string().default('mongodb://localhost:27017/tracemind'),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  JWT_ACCESS_SECRET: z
    .string()
    .min(16)
    .default('tracemind_dev_access_secret_key_change_in_prod'),
  JWT_REFRESH_SECRET: z
    .string()
    .min(16)
    .default('tracemind_dev_refresh_secret_key_change_in_prod'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
});

export const env = envSchema.parse(process.env);

if (
  env.NODE_ENV === 'production' &&
  (env.JWT_ACCESS_SECRET.includes('change_in_prod') ||
    env.JWT_REFRESH_SECRET.includes('change_in_prod'))
) {
  throw new Error('Production startup aborted: default JWT secrets must be replaced');
}
