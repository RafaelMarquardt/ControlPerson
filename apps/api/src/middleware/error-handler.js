import { ZodError } from 'zod';

export function errorHandler(error, _req, res, _next) {
  if (error instanceof ZodError) return res.status(422).json({ detail: error.issues });
  if (error.code === 'P2002') return res.status(409).json({ detail: 'Registro ja cadastrado' });
  if (error.code === 'P2003') return res.status(409).json({ detail: 'Operacao bloqueada por registros vinculados' });
  if (error.code === 'P2034') return res.status(409).json({ detail: 'Outra operação alterou os dados. Atualize a lista e tente novamente.' });
  if (error.type === 'entity.parse.failed') return res.status(400).json({ detail: 'JSON invalido' });
  if (error.type === 'entity.too.large') return res.status(413).json({ detail: 'Corpo da requisicao muito grande' });
  if (error.status && error.status < 500) return res.status(error.status).json({ detail: error.message });
  console.error('Erro interno da API:', error.code || error.name);
  res.status(500).json({ detail: 'Erro interno do servidor' });
}
