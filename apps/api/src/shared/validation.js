import { z } from 'zod';

export const nome = z.string().trim().min(1).max(100);
export const descricao = z.string().max(10000).nullable().optional();
export const id = z.number().int().positive();
export const dinheiro = z.union([z.string(), z.number().finite()])
  .transform(String)
  .pipe(z.string().regex(/^-?\d{1,10}(\.\d{1,2})?$/, 'Use ate 10 inteiros e 2 casas decimais'));
export const data = z.iso.date().transform(value => new Date(`${value}T00:00:00.000Z`));

export const routeId = z.coerce.number().int().positive();
