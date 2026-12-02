import { Router } from 'express';
import { portadorSchema } from './portadores.schemas.js';
import { routeId } from '../../shared/validation.js';
import { fail } from '../../shared/http-error.js';
import { owner, ownedPortador } from '../../shared/ownership.js';
import { serialize } from '../../shared/serialize.js';

export function createPortadoresRouter({ db }) {
  const router = Router();
  router.get('/', async (req, res) => {
    res.json(serialize(await db.portador.findMany({ where: ownedPortador(req), orderBy: { id_portador: 'asc' } })));
  });
  router.post('/', async (req, res) => {
    const input = portadorSchema.parse(req.body);
    const wallet = await db.carteira.findFirst({ where: { id_carteira: input.id_carteira, ativo: true, ...owner(req) } });
    if (!wallet) throw fail(404, 'Carteira nao encontrada');
    res.status(201).json(serialize(await db.portador.create({ data: input })));
  });
  router.get('/:id', async (req, res) => {
    const portador = await db.portador.findFirst({ where: { id_portador: routeId.parse(req.params.id), ...ownedPortador(req) } });
    if (!portador) throw fail(404, 'Portador nao encontrado');
    res.json(serialize(portador));
  });
  return router;
}
