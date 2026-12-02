import { z } from 'zod';
import { id, dinheiro, descricao, data } from '../../shared/validation.js';

export const lancamentoSchema = z.object({
  id_portador: id,
  id_analitica: id,
  valor: dinheiro.refine(value => Number(value) > 0, 'Valor deve ser positivo; use tipo para entrada/saida'),
  tipo: z.enum(['entrada', 'saida']),
  descricao,
  data_lancamento: data,
  pago: z.boolean().default(false),
  data_pagamento: data.nullable().optional(),
}).refine(value => value.pago === Boolean(value.data_pagamento), {
  message: 'Informe data_pagamento somente quando pago for true', path: ['data_pagamento'],
});
