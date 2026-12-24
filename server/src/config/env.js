import { z } from 'zod';

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(5000),
    MONGODB_URI: z.string().optional(),
    JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters long'),
    SESSION_TTL_HOURS: z.coerce.number().int().positive().default(168),
    CLIENT_ORIGIN: z.string().default('http://localhost:5173,http://127.0.0.1:5173'),
    COOKIE_SAME_SITE: z.enum(['lax', 'strict', 'none']).default('lax'),
    BCRYPT_ROUNDS: z.coerce.number().int().min(4).max(15).default(12),
    UPLOAD_DIR: z.string().default('uploads'),
    TRUST_PROXY: z.coerce.number().int().min(0).default(0),
    RATE_LIMIT_MAX: z.coerce.number().int().positive().default(300),
    AUTH_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(20),
  })
  // Tests connect to an in-memory database supplied by the test harness instead.
  .refine((env) => env.NODE_ENV === 'test' || env.MONGODB_URI, {
    message: 'MONGODB_URI is required',
    path: ['MONGODB_URI'],
  })
  .refine((env) => env.NODE_ENV !== 'production' || env.BCRYPT_ROUNDS >= 10, {
    message: 'BCRYPT_ROUNDS must be at least 10 in production',
    path: ['BCRYPT_ROUNDS'],
  });

function loadConfig() {
  const result = envSchema.safeParse(process.env);
  const problems = result.success
    ? []
    : result.error.issues.map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`);
  // The default only suits local development; production must name its own HTTPS origin(s),
  // or a page on localhost would be trusted for credentialed, state-changing requests.
  if (process.env.NODE_ENV === 'production' && !process.env.CLIENT_ORIGIN?.trim()) {
    problems.push('  - CLIENT_ORIGIN: must be set explicitly in production (e.g. https://lostory.example)');
  }
  if (problems.length) {
    throw new Error(`Invalid environment configuration:\n${problems.join('\n')}`);
  }

  const env = result.data;
  return Object.freeze({
    ...env,
    isProduction: env.NODE_ENV === 'production',
    clientOrigins: env.CLIENT_ORIGIN.split(',').map((origin) => origin.trim()),
  });
}

export const config = loadConfig();
