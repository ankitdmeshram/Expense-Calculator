import { z } from 'zod';

/**
 * Environment is validated once at startup. The app refuses to boot with bad config.
 * Never read `process.env` anywhere else.
 */
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DB_HOST: z.string().min(1, 'DB_HOST is required'),
  DB_PORT: z.coerce.number().int().positive().default(3306),
  DB_USER: z.string().min(1, 'DB_USER is required'),
  DB_PASSWORD: z.string().default(''),
  DB_NAME: z.string().min(1, 'DB_NAME is required'),
  /** Cloud MySQL providers require TLS. Set to "false" only for a local MySQL without TLS. */
  DB_SSL: z.enum(['true', 'false']).default('true').transform((v) => v === 'true'),
  /** Path to the provider's CA certificate, if it isn't signed by a public CA (e.g. Aiven). */
  DB_SSL_CA: z.string().optional(),
  DB_POOL_SIZE: z.coerce.number().int().positive().default(5),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  CORS_ORIGIN: z
    .string()
    .default('http://localhost:5173')
    .transform((v) => v.split(',').map((o) => o.trim()).filter(Boolean)),
  /** Serve Swagger UI at /api/docs. Defaults to on, except in production. */
  SWAGGER_ENABLED: z.enum(['true', 'false']).optional(),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('❌ Invalid environment variables:\n' + z.prettifyError(parsed.error));
  process.exit(1);
}

export const env = {
  ...parsed.data,
  isProduction: parsed.data.NODE_ENV === 'production',
  swaggerEnabled: (parsed.data.SWAGGER_ENABLED ?? String(parsed.data.NODE_ENV !== 'production')) === 'true',
} as const;
