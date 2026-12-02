import 'dotenv/config';
import { z } from 'zod';

export function loadConfig(env = process.env) {
  const parsed = z.object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(8000),
    DATABASE_URL: z.string().url().refine(value => value.startsWith('mysql://'), 'Use uma URL mysql://'),
    SECRET_KEY: z.string().min(32, 'SECRET_KEY precisa ter pelo menos 32 caracteres'),
    ACCESS_TOKEN_EXPIRE_MINUTES: z.coerce.number().int().positive().default(60),
    CORS_ORIGINS: z.string().default('http://localhost:5173,http://127.0.0.1:5173'),
    TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  }).parse(env);
  return { ...parsed, origins: parsed.CORS_ORIGINS.split(',').map(value => value.trim()).filter(Boolean) };
}
