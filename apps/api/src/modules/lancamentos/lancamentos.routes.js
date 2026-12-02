import { Router } from 'express';
import { lancamentoSchema } from './lancamentos.schemas.js';
import { routeId } from '../../shared/validation.js';
import { fail } from '../../shared/http-error.js';
import { owner, ownedLancamento } from '../../shared/ownership.js';
import { serialize } from '../../shared/serialize.js';

export function createLancamentosRouter({ db }) {
  const router = Router();
  router.get('/', async (req, res) => {
    res.json(serialize(await db.lancamento.findMany({ where: ownedLancamento(req),
      orderBy: [{ data_lancamento: 'desc' }, { id_lancamento: 'desc' }], take: 100 })));
  });
  router.post('/', async (req, res) => {
    const input = lancamentoSchema.parse(req.body);
    const portador = await db.portador.findFirst({ where: { id_portador: input.id_portador, ativo: true,
      carteira: { ...owner(req), ativo: true } } });
    if (!portador) throw fail(404, 'Portador nao encontrado');
    const analitica = await db.analitica.findUnique({ where: { id_analitica: input.id_analitica } });
    if (!analitica) throw fail(422, 'Analitica nao encontrada');
    res.status(201).json(serialize(await db.lancamento.create({ data: input })));
  });
  router.get('/:id', async (req, res) => {
    const lancamento = await db.lancamento.findFirst({ where: { id_lancamento: routeId.parse(req.params.id), ...ownedLancamento(req) } });
    if (!lancamento) throw fail(404, 'Lancamento nao encontrado');
    res.json(serialize(lancamento));
  });
  return router;
}
