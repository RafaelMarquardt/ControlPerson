import { z } from 'zod';
import { nome } from '../../shared/validation.js';

export const signupSchema = z.object({
  nome,
  email: z.email().max(120).transform(value => value.toLowerCase()),
  senha: z.string().min(8).refine(value => Buffer.byteLength(value, 'utf8') <= 72, 'Senha deve ter ate 72 bytes'),
});
export const loginSchema = signupSchema.pick({ email: true }).extend({ senha: z.string().min(1).max(1024) });
