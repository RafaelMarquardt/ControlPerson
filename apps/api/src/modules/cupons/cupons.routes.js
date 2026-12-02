import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { categories } from '../../shared/classification.js';
import { parseNfce } from './xml.js';
import { consultParana } from './parana.js';
import { fail } from '../../shared/http-error.js';

const previewSchema = z.union([
  z.object({ xml: z.string().min(1).max(512000) }).strict(),
  z.object({ url: z.string().url().max(4096) }).strict(),
]);
const saveSchema = z.object({
  token: z.string().min(1).max(1500000),
  categorias: z.array(z.object({ numero: z.number().int().positive(), categoria: z.enum(categories.map(item => item.id)) })).min(1).max(990),
});
export function createCuponsRouter({ db, config, consult = consultParana }) {
  const router = Router();
  router.use(rateLimit({ windowMs: 60 * 1000, limit: 20, standardHeaders: 'draft-8', legacyHeaders: false, message: { detail: 'Aguarde um minuto antes de consultar mais cupons.' } }));
  router.get('/categorias', (_req, res) => res.json(categories));
  router.post('/prever', async (req, res) => {
    const input = previewSchema.parse(req.body);
    const cupom = 'xml' in input ? parseNfce(input.xml) : await consult(input.url);
    const token = jwt.sign({ cupom }, config.SECRET_KEY, { algorithm: 'HS256', issuer: 'controlperson-cupons', audience: String(req.user.id_usuario), expiresIn: '15m' });
    res.json({ cupom, token });
  });
  router.get('/', async (req, res) => {
    res.json(await db.cupomFiscal.findMany({ where: { id_usuario: req.user.id_usuario }, include: { itens: { orderBy: { numero: 'asc' } } }, orderBy: [{ data_emissao: 'desc' }, { id_cupom: 'desc' }], take: 50 }));
  });
  router.post('/', async (req, res) => {
    const input = saveSchema.parse(req.body);
    let cupom;
    try { cupom = jwt.verify(input.token, config.SECRET_KEY, { algorithms: ['HS256'], issuer: 'controlperson-cupons', audience: String(req.user.id_usuario) }).cupom; }
    catch { throw fail(422, 'A prévia expirou ou pertence a outra conta. Consulte o cupom novamente.'); }
    const selected = new Map(input.categorias.map(item => [item.numero, item.categoria]));
    if (selected.size !== input.categorias.length || selected.size !== cupom.itens.length || cupom.itens.some(item => !selected.has(item.numero))) throw fail(422, 'Revise a categoria de todos os itens');
    const { avisos: _avisos, itens, ...data } = cupom;
    try {
      const saved = await db.cupomFiscal.create({ data: { ...data, data_emissao: new Date(data.data_emissao), id_usuario: req.user.id_usuario,
        itens: { create: itens.map(item => ({ ...item, categoria: selected.get(item.numero), ...(selected.get(item.numero) !== item.categoria ? { origem_classificacao: 'manual', confianca: 'alta' } : {}) })) } }, include: { itens: true } });
      res.status(201).json(saved);
    } catch (error) { if (error.code === 'P2002') throw fail(409, 'Este cupom já foi importado na sua conta'); throw error; }
  });
  return router;
}
