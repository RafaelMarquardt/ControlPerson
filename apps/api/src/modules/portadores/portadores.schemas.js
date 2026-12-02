import { z } from 'zod';
import { id, nome, descricao, dinheiro } from '../../shared/validation.js';

export const portadorSchema = z.object({
  id_carteira: id, nome, descricao,
  tipo: z.enum(['dinheiro', 'conta', 'cartao_credito', 'pix']),
  saldo_inicial: dinheiro.default('0'),
});
