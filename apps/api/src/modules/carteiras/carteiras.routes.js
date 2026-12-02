import { Router } from 'express';
import { carteiraSchema } from './carteiras.schemas.js';
import { routeId } from '../../shared/validation.js';
import { fail } from '../../shared/http-error.js';
import { owner } from '../../shared/ownership.js';

export function createCarteirasRouter({ db }) {
  const router = Router();
  router.get('/', async (req, res) => {
    res.json(await db.carteira.findMany({ where: owner(req), orderBy: { id_carteira: 'asc' } }));
  });
  router.post('/', async (req, res) => {
    const input = carteiraSchema.parse(req.body);
    res.status(201).json(await db.carteira.create({ data: { ...input, ...owner(req) } }));
  });
  router.get('/:id', async (req, res) => {
    const wallet = await db.carteira.findFirst({ where: { id_carteira: routeId.parse(req.params.id), ...owner(req) } });
    if (!wallet) throw fail(404, 'Carteira nao encontrada');
    res.json(wallet);
  });
  router.delete('/:id', async (req, res) => {
    const result = await db.carteira.deleteMany({ where: { id_carteira: routeId.parse(req.params.id), ...owner(req) } });
    if (!result.count) throw fail(404, 'Carteira nao encontrada');
    res.json({ ok: true });
  });
  return router;
}
