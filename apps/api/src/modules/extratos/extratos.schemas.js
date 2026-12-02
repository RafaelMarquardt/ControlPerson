import { z } from 'zod';
import { banks } from './classification.js';
import { categories } from '../../shared/classification.js';

export const category = z.enum(categories.map(item => item.id));
export const sourceSchema = z.object({
  banco: z.enum(banks),
  referencia: z.string().regex(/^20\d{2}-(0[1-9]|1[0-2])$/),
  texto: z.string().min(1).max(350000),
});
export const rowSchema = z.object({
  numero: z.number().int().positive().max(2147483647),
  data_compra: z.iso.date().refine(value => /^(19|20)\d{2}-/.test(value), 'Use uma data entre 1900 e 2099'),
  descricao: z.string().trim().min(1).max(250),
  valor: z.string().regex(/^\d{1,10}\.\d{2}$/).refine(value => Number(value) > 0),
  natureza: z.enum(['compra', 'encargo', 'estorno', 'pagamento']),
  categoria: category,
});
export const previewSchema = sourceSchema.omit({ texto: true }).extend({
  id_portador: z.number().int().positive(),
  nome_arquivo: z.string().trim().min(1).max(180),
  total_fatura: z.string().regex(/^-?\d{1,10}\.\d{2}$/),
  itens: z.array(rowSchema).min(1).max(500),
}).refine(value => new Set(value.itens.map(item => item.numero)).size === value.itens.length, 'Numeração de itens repetida');
export const importSchema = z.object({
  token: z.string().min(1).max(1500000),
  confirmar_duplicidades: z.boolean().default(false),
  confirmar_diferenca: z.boolean().default(false),
});
const version = { versao: z.number().int().nonnegative() };
export const actionSchema = z.discriminatedUnion('acao', [
  z.object({ acao: z.literal('vincular'), id_lancamento: z.number().int().positive(), ...version }),
  z.object({ acao: z.literal('criar'), id_analitica: z.number().int().positive(), confirmar_novo: z.boolean().default(false), ...version }),
  z.object({ acao: z.literal('ignorar'), ...version }),
]);
