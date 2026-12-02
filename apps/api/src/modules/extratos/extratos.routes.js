import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { createHash } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { sourceSchema, previewSchema, importSchema, actionSchema } from './extratos.schemas.js';
import { parseStatementText } from './pdf-text.js';
import { cardFor, fingerprint, suggestions, reconcile, importOwner } from './reconciliation.js';
import { cents, decimal } from '../../shared/money.js';
import { routeId } from '../../shared/validation.js';
import { fail } from '../../shared/http-error.js';

function net(rows) { return rows.reduce((sum, row) => sum + (row.natureza === 'pagamento' ? 0 : cents(row.valor) * (row.natureza === 'estorno' ? -1 : 1)), 0); }
async function duplicates(db, userId, cardId, rows) {
  const existing = await db.itemExtratoCartao.findMany({ where: { importacao: importOwner(userId, cardId), fingerprint: { in: rows.map(fingerprint) } }, select: { fingerprint: true } });
  const known = new Set(existing.map(item => item.fingerprint));
  const count = new Map();
  rows.forEach(row => count.set(fingerprint(row), (count.get(fingerprint(row)) || 0) + 1));
  return rows.map(row => known.has(fingerprint(row)) || count.get(fingerprint(row)) > 1);
}
export function createExtratosRouter({ db, config }) {
  const router = Router();
  router.use(rateLimit({ windowMs: 60000, limit: 60, standardHeaders: 'draft-8', legacyHeaders: false, message: { detail: 'Aguarde antes de continuar a importação.' } }));
  router.get('/analiticas', async (_req, res) => res.json(await db.analitica.findMany({ orderBy: { nome: 'asc' } })));
  router.post('/analisar', (req, res) => res.json(parseStatementText(sourceSchema.parse(req.body))));
  router.post('/prever', async (req, res) => {
    const input = previewSchema.parse(req.body);
    await cardFor(db, req.user.id_usuario, input.id_portador);
    const flags = await duplicates(db, req.user.id_usuario, input.id_portador, input.itens);
    const diferenca = decimal(cents(input.total_fatura, true) - net(input.itens));
    const payload = { ...input, itens: input.itens.map((item, index) => ({ ...item, possivel_duplicidade: flags[index] })), diferenca };
    const token = jwt.sign({ extrato: payload }, config.SECRET_KEY, { algorithm: 'HS256', issuer: 'controlperson-extratos', audience: String(req.user.id_usuario), expiresIn: '15m' });
    res.json({ ...payload, token });
  });
  router.post('/', async (req, res) => {
    const input = importSchema.parse(req.body);
    let extracted;
    try { extracted = jwt.verify(input.token, config.SECRET_KEY, { algorithms: ['HS256'], issuer: 'controlperson-extratos', audience: String(req.user.id_usuario) }).extrato; }
    catch { throw fail(422, 'A revisão expirou ou pertence a outra conta. Revise a fatura novamente.'); }
    const data = previewSchema.parse(extracted);
    if (cents(data.total_fatura, true) !== net(data.itens) && !input.confirmar_diferenca) throw fail(422, 'Confira a diferença para o total da fatura e confirme a revisão');
    const financialRows = data.itens.map(fingerprint).sort();
    const hash = createHash('sha256').update(JSON.stringify(financialRows)).digest('hex');
    try {
      const saved = await db.$transaction(async tx => {
        await cardFor(tx, req.user.id_usuario, data.id_portador);
        const flags = await duplicates(tx, req.user.id_usuario, data.id_portador, data.itens);
        if (flags.some(Boolean) && !input.confirmar_duplicidades) throw fail(409, 'Há movimentos parecidos já importados ou repetidos no arquivo. Revise e confirme a duplicidade.');
        return tx.importacaoCartao.create({ data: { id_usuario: req.user.id_usuario, id_portador: data.id_portador, banco: data.banco,
          nome_arquivo: data.nome_arquivo, referencia: data.referencia, total_fatura: data.total_fatura, hash,
          itens: { create: data.itens.map((item, index) => ({ ...item, data_compra: new Date(`${item.data_compra}T00:00:00Z`), fingerprint: fingerprint(item), possivel_duplicidade: flags[index] })) } }, include: { itens: true } });
      }, { isolationLevel: 'Serializable' });
      res.status(201).json(saved);
    } catch (error) { if (error.code === 'P2002') throw fail(409, 'Estes movimentos já foram importados neste cartão'); throw error; }
  });
  router.get('/', async (req, res) => res.json(await db.importacaoCartao.findMany({ where: importOwner(req.user.id_usuario), include: { portador: { select: { nome: true } }, _count: { select: { itens: true } } }, orderBy: { id_importacao: 'desc' }, take: 50 })));
  router.get('/:id', async (req, res) => {
    const batch = await db.importacaoCartao.findFirst({ where: { id_importacao: routeId.parse(req.params.id), ...importOwner(req.user.id_usuario) }, include: { portador: { select: { nome: true } }, itens: { orderBy: { numero: 'asc' }, include: { lancamento: { select: { id_lancamento: true, descricao: true, valor: true } } } } } });
    if (!batch) throw fail(404, 'Importação não encontrada');
    res.json(batch);
  });
  router.get('/itens/:id/sugestoes', async (req, res) => {
    const item = await db.itemExtratoCartao.findFirst({ where: { id_item: routeId.parse(req.params.id), importacao: importOwner(req.user.id_usuario) }, include: { importacao: true } });
    if (!item) throw fail(404, 'Movimento não encontrado');
    if (item.estado !== 'pendente') return res.json([]);
    res.json(await suggestions(db, item, req.user.id_usuario, item.importacao.id_portador));
  });
  router.post('/itens/:id/conciliar', async (req, res) => {
    try { res.json(await reconcile(db, req.user.id_usuario, routeId.parse(req.params.id), actionSchema.parse(req.body))); }
    catch (error) { if (error.code === 'P2002') throw fail(409, 'Este lançamento já foi vinculado a outro movimento'); throw error; }
  });
  return router;
}
