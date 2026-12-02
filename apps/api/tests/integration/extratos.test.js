import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { createApp } from '../../src/app.js';
import { parseStatementText } from '../../src/modules/extratos/pdf-text.js';
import { classifyCard } from '../../src/modules/extratos/classification.js';
import { rankCandidate, reconcile, suggestions } from '../../src/modules/extratos/reconciliation.js';

const sample = ['FATURA DE TESTE - DADOS SINTETICOS', '05 NOV SUPERMERCADO BOM 128,40', '06 NOV IFOOD 42,90', '07 NOV ESTORNO LOJA -20,00', '08 NOV PAGAMENTO RECEBIDO -500,00', '09 NOV ANUIDADE 12,00'].join('\n');
const row = { numero: 1, data_compra: '2026-11-05', descricao: 'SUPERMERCADO BOM', valor: '128.40', natureza: 'compra', categoria: 'mercado' };
const config = { TRUST_PROXY: 0, origins: [], SECRET_KEY: 'test-secret-with-at-least-32-characters', ACCESS_TOKEN_EXPIRE_MINUTES: 60 };
const auth = (id = 7) => ({ Authorization: `Bearer ${jwt.sign({}, config.SECRET_KEY, { subject: String(id), expiresIn: '1h' })}` });

test('leitor heuristico reconhece datas numericas e abreviadas para os bancos selecionaveis', () => {
  for (const banco of ['nubank', 'mercado_pago', 'banco_do_brasil', 'inter']) {
    const data = parseStatementText({ texto: sample, banco, referencia: '2026-11' });
    assert.equal(data.itens.length, 5);
    assert.deepEqual(data.itens.map(item => item.natureza), ['compra', 'compra', 'estorno', 'pagamento', 'encargo']);
    assert.equal(data.itens[0].categoria, 'mercado');
    assert.equal(data.itens[1].categoria, 'alimentacao');
    assert.equal(data.itens[0].data_compra, '2026-11-05');
  }
  const data = parseStatementText({ texto: '05/11/2026 POSTO EXEMPLO R$ 1.234,56\n06/11 FARMACIA EXEMPLO 50,00', banco: 'inter', referencia: '2026-11' });
  assert.equal(data.itens[0].valor, '1234.56');
  assert.equal(data.itens[0].categoria, 'carro');
  assert.equal(data.itens[1].categoria, 'saude');
});
test('leitura preserva estornos, pagamentos, parcelas e sinaliza linhas nao reconhecidas', () => {
  const data = parseStatementText({ texto: '05/12 LOJA PARCELA 02/10 100,00\n31/11 LOJA 40,00\n06/12 LINHA SEM VALOR\n07/12 LOJA\n42,00', banco: 'nubank', referencia: '2027-01' });
  assert.equal(data.itens[0].data_compra, '2026-12-05');
  assert.match(data.itens[0].descricao, /PARCELA 02\/10/);
  assert.equal(data.itens[1].valor, '42.00');
  assert.equal(data.total_nao_reconhecidas, 2);
  assert.equal(classifyCard('PAG*IFOOD', false).natureza, 'compra');
  assert.equal(classifyCard('Pagamento recebido', true).natureza, 'pagamento');
});
test('correspondencias exigem valor exato, direcao e janela de tres dias', () => {
  const candidate = { id_lancamento: 10, valor: '128.40', tipo: 'saida', descricao: 'SUPERMERCADO BOM', data_lancamento: new Date('2026-11-05') };
  assert.equal(rankCandidate(row, candidate).score, 100);
  assert.equal(rankCandidate(row, { ...candidate, valor: '128.41' }), null);
  assert.equal(rankCandidate(row, { ...candidate, tipo: 'entrada' }), null);
  assert.equal(rankCandidate(row, { ...candidate, data_lancamento: new Date('2026-11-09') }), null);
  assert.ok(rankCandidate(row, { ...candidate, data_lancamento: new Date('2026-11-08') }));
});
test('busca de sugestoes filtra dono, cartao e vinculos ja utilizados', async () => {
  const db = { lancamento: { findMany: async ({ where }) => {
    assert.equal(where.id_portador, 3); assert.equal(where.portador.carteira.id_usuario_admin, 7);
    assert.deepEqual(where.conciliacao_cartao, { is: null }); return [];
  } } };
  assert.deepEqual(await suggestions(db, row, 7, 3), []);
  assert.deepEqual(await suggestions({}, { ...row, natureza: 'pagamento' }, 7, 3), []);
});

// Dublê transacional: valida rollback e regras de negocio, sem simular garantias de isolamento do MySQL.
function database({ natureza = 'compra', existing = true, duplicate = false } = {}) {
  let state = { rows: [{ ...row, id_item: 1, id_importacao: 1, estado: 'pendente', versao: 0, natureza, id_lancamento: null, possivel_duplicidade: duplicate, data_compra: new Date(row.data_compra), importacao: { id_portador: 3, id_usuario: 7 } }],
    ledger: existing ? [{ id_lancamento: 10, id_portador: 3, valor: '128.40', tipo: natureza === 'estorno' ? 'entrada' : 'saida', data_lancamento: new Date(row.data_compra), descricao: row.descricao }] : [] };
  let tail = Promise.resolve();
  const linked = id => state.rows.some(item => item.id_lancamento === id);
  const owned = where => !where.portador || where.portador.carteira.id_usuario_admin === 7;
  const filter = where => state.ledger.filter(item => (!where.id_lancamento || item.id_lancamento === where.id_lancamento) && item.id_portador === where.id_portador && owned(where) && (!where.valor || item.valor === where.valor) && (!where.tipo || item.tipo === where.tipo) && (!where.conciliacao_cartao || !linked(item.id_lancamento)));
  const db = {
    portador: { findFirst: async ({ where }) => where.id_portador === 3 && where.carteira.id_usuario_admin === 7 ? { id_portador: 3 } : null },
    itemExtratoCartao: {
      findFirst: async ({ where }) => where.importacao.id_usuario === 7 ? state.rows.find(item => item.id_item === where.id_item) || null : null,
      updateMany: async ({ where }) => { const item = state.rows.find(item => item.id_item === where.id_item && item.estado === where.estado && item.versao === where.versao); if (!item) return { count: 0 }; item.versao++; return { count: 1 }; },
      update: async ({ where, data }) => { const item = state.rows.find(item => item.id_item === where.id_item); if (data.id_lancamento && linked(data.id_lancamento)) throw Object.assign(new Error('unique'), { code: 'P2002' }); Object.assign(item, data); return structuredClone(item); },
    },
    lancamento: {
      findFirst: async ({ where }) => filter(where)[0] || null,
      findMany: async ({ where }) => filter(where),
      create: async ({ data }) => { const item = { id_lancamento: 100 + state.ledger.length, ...data }; state.ledger.push(item); return item; },
    },
    analitica: { findUnique: async ({ where }) => where.id_analitica === 1 ? { id_analitica: 1 } : null },
    $transaction: async (callback, options) => {
      assert.equal(options.isolationLevel, 'Serializable');
      const previous = tail; let release; tail = new Promise(resolve => { release = resolve; });
      await previous; const before = structuredClone(state);
      try { return await callback(db); } catch (error) { state = before; throw error; } finally { release(); }
    },
    snapshot: () => structuredClone(state),
  };
  return db;
}
test('vincular aproveita lancamento existente sem criar despesa ou marcar pagamento', async () => {
  const db = database();
  const result = await reconcile(db, 7, 1, { acao: 'vincular', id_lancamento: 10, versao: 0 });
  assert.equal(result.estado, 'conciliado'); assert.equal(result.id_lancamento, 10);
  assert.equal(db.snapshot().ledger.length, 1);
  assert.equal(db.snapshot().ledger[0].pago, undefined);
});
test('criar registra somente um lancamento no cartao e como nao pago', async () => {
  const db = database({ existing: false });
  await reconcile(db, 7, 1, { acao: 'criar', id_analitica: 1, versao: 0, confirmar_novo: false });
  const ledger = db.snapshot().ledger;
  assert.equal(ledger.length, 1); assert.equal(ledger[0].id_portador, 3);
  assert.equal(ledger[0].valor, '128.40'); assert.equal(ledger[0].pago, false); assert.equal(ledger[0].tipo, 'saida');
});
test('estorno cria entrada; pagamento de fatura so pode ser ignorado', async () => {
  const refund = database({ existing: false, natureza: 'estorno' });
  await reconcile(refund, 7, 1, { acao: 'criar', id_analitica: 1, versao: 0 });
  assert.equal(refund.snapshot().ledger[0].tipo, 'entrada');
  const payment = database({ existing: false, natureza: 'pagamento' });
  await assert.rejects(() => reconcile(payment, 7, 1, { acao: 'criar', id_analitica: 1, versao: 0 }), /Pagamento de fatura/);
  assert.equal(payment.snapshot().ledger.length, 0); assert.equal(payment.snapshot().rows[0].versao, 0);
  await reconcile(payment, 7, 1, { acao: 'ignorar', versao: 0 });
  assert.equal(payment.snapshot().rows[0].estado, 'ignorado');
});
test('possivel duplicidade exige confirmacao explicita e falha faz rollback', async () => {
  const db = database();
  await assert.rejects(() => reconcile(db, 7, 1, { acao: 'criar', id_analitica: 1, versao: 0 }), /duplicidade/);
  assert.equal(db.snapshot().rows[0].versao, 0); assert.equal(db.snapshot().ledger.length, 1);
  await reconcile(db, 7, 1, { acao: 'criar', id_analitica: 1, versao: 0, confirmar_novo: true });
  assert.equal(db.snapshot().ledger.length, 2);
});
test('duas confirmacoes do mesmo movimento nao criam duas despesas', async () => {
  const db = database({ existing: false });
  const action = { acao: 'criar', id_analitica: 1, versao: 0 };
  const results = await Promise.allSettled([reconcile(db, 7, 1, action), reconcile(db, 7, 1, action)]);
  assert.equal(results.filter(result => result.status === 'fulfilled').length, 1);
  assert.equal(db.snapshot().ledger.length, 1);
});
test('conciliação recusa usuario alheio, versao antiga e alvo inexistente', async () => {
  const db = database();
  await assert.rejects(() => reconcile(db, 8, 1, { acao: 'ignorar', versao: 0 }), /encontrado/);
  await assert.rejects(() => reconcile(db, 7, 1, { acao: 'ignorar', versao: 5 }), /alterado/);
  await assert.rejects(() => reconcile(db, 7, 1, { acao: 'vincular', id_lancamento: 999, versao: 0 }), /não está disponível/);
  assert.equal(db.snapshot().rows[0].estado, 'pendente');
});

function http(overrides = {}) {
  const db = { usuario: { findUnique: async ({ where }) => ({ id_usuario: where.id_usuario, ativo: true }) },
    portador: { findFirst: async ({ where }) => where.id_portador === 3 && where.carteira.id_usuario_admin === 7 ? { id_portador: 3 } : null },
    itemExtratoCartao: { findMany: async () => [] }, importacaoCartao: { create: async ({ data }) => ({ id_importacao: 1, ...data }) }, ...overrides };
  db.$transaction ||= async (callback, options) => { assert.equal(options.isolationLevel, 'Serializable'); return callback(db); };
  return createApp({ db, config });
}
const input = { id_portador: 3, banco: 'nubank', referencia: '2026-11', nome_arquivo: 'fatura.pdf', total_fatura: '128.40', itens: [row] };
async function preview(app, data = input) {
  const result = await request(app).post('/extratos/prever').set(auth()).send(data);
  assert.equal(result.status, 200); return result.body;
}
test('API exige login e recusa cartao de outra conta', async () => {
  const app = http();
  assert.equal((await request(app).post('/extratos/analisar').send({ texto: sample, banco: 'nubank', referencia: '2026-11' })).status, 401);
  assert.equal((await request(app).post('/extratos/prever').set(auth()).send({ ...input, id_portador: 99 })).status, 404);
});
test('API importa os movimentos assinados sem criar lancamentos automaticamente', async () => {
  const app = http({ importacaoCartao: { create: async ({ data }) => {
    assert.equal(data.id_usuario, 7); assert.equal(data.id_portador, 3); assert.equal(data.itens.create.length, 1);
    assert.equal(data.itens.create[0].id_lancamento, undefined); return { id_importacao: 1 };
  } } });
  const data = await preview(app);
  assert.equal((await request(app).post('/extratos').set(auth()).send({ token: data.token })).status, 201);
  assert.equal((await request(app).post('/extratos').set(auth(8)).send({ token: data.token })).status, 422);
});
test('diferenca para a fatura exige revisao explicita e pagamentos nao sao despesas', async () => {
  const app = http();
  const data = await preview(app, { ...input, total_fatura: '200.00', itens: [row, { ...row, numero: 2, natureza: 'pagamento', valor: '500.00' }] });
  assert.equal(data.diferenca, '71.60');
  assert.equal((await request(app).post('/extratos').set(auth()).send({ token: data.token })).status, 422);
  assert.equal((await request(app).post('/extratos').set(auth()).send({ token: data.token, confirmar_diferenca: true })).status, 201);
});
test('movimentos repetidos e relatorios ja importados retornam conflito', async () => {
  const app = http();
  const data = await preview(app, { ...input, total_fatura: '256.80', itens: [row, { ...row, numero: 2 }] });
  assert.equal(data.itens[0].possivel_duplicidade, true);
  assert.equal((await request(app).post('/extratos').set(auth()).send({ token: data.token })).status, 409);
  const duplicate = http({ importacaoCartao: { create: async () => { throw Object.assign(new Error('duplicate'), { code: 'P2002' }); } } });
  const existing = await preview(duplicate);
  assert.equal((await request(duplicate).post('/extratos').set(auth()).send({ token: existing.token })).status, 409);
});
test('conflito serializavel pede atualizacao em vez de repetir uma operacao financeira', async () => {
  const app = http({ $transaction: async () => { throw Object.assign(new Error('deadlock'), { code: 'P2034' }); } });
  const data = await preview(app);
  assert.equal((await request(app).post('/extratos').set(auth()).send({ token: data.token })).status, 409);
});
