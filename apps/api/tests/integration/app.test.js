import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../../src/app.js';
import { loadConfig } from '../../src/config/env.js';
import { lancamentoSchema } from '../../src/modules/lancamentos/lancamentos.schemas.js';
import { portadorSchema } from '../../src/modules/portadores/portadores.schemas.js';

const config = loadConfig({ NODE_ENV: 'test', DATABASE_URL: 'mysql://test:test@localhost/test', SECRET_KEY: 'test-secret-with-at-least-32-characters' });
const user = { id_usuario: 7, nome: 'Teste', email: 'teste@example.com', ativo: true };
const token = jwt.sign({}, config.SECRET_KEY, { subject: '7', expiresIn: '1h' });
const auth = { Authorization: `Bearer ${token}` };
function setup(overrides = {}) {
  const db = { usuario: { findUnique: async () => user }, ...overrides };
  return createApp({ db, config });
}
test('health funciona com e sem prefixo /api', async () => {
  for (const path of ['/health', '/api/health']) {
    const res = await request(setup()).get(path);
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { status: 'ok' });
  }
});
test('recusa acesso sem token, expirado, assinatura invalida e usuario inativo', async () => {
  const invalid = [undefined,
    jwt.sign({}, config.SECRET_KEY, { subject: '7', expiresIn: -1 }),
    jwt.sign({}, 'wrong-secret', { subject: '7' }),
    jwt.sign({}, config.SECRET_KEY, { subject: 'invalid' })];
  for (const value of invalid) {
    const req = request(setup()).get('/carteiras');
    if (value) req.set('Authorization', `Bearer ${value}`);
    assert.equal((await req).status, 401);
  }
  assert.equal((await request(setup({ usuario: { findUnique: async () => ({ ...user, ativo: false }) } }))
    .get('/carteiras').set(auth)).status, 401);
});
test('carteira pertence ao usuario autenticado mesmo com administrador forjado', async () => {
  let saved;
  const app = setup({ carteira: { create: async ({ data }) => { saved = data; return { id_carteira: 1, ...data }; } } });
  const res = await request(app).post('/api/carteiras/').set(auth).send({ nome: 'Minha carteira', id_usuario_admin: 999 });
  assert.equal(res.status, 201);
  assert.equal(saved.id_usuario_admin, 7);
});
test('listas sempre filtram pelo dono, inclusive relacoes aninhadas', async () => {
  const seen = {};
  const app = setup(Object.fromEntries(['carteira', 'portador', 'lancamento'].map(model => [model, {
    findMany: async ({ where }) => { seen[model] = where; return []; },
  }])));
  for (const path of ['/carteiras', '/portadores', '/lancamentos']) assert.equal((await request(app).get(path).set(auth)).status, 200);
  assert.deepEqual(seen, {
    carteira: { id_usuario_admin: 7 },
    portador: { carteira: { id_usuario_admin: 7 } },
    lancamento: { portador: { carteira: { id_usuario_admin: 7 } } },
  });
});
test('consulta e exclusao de carteira alheia retornam 404', async () => {
  const app = setup({ carteira: {
    findFirst: async ({ where }) => { assert.deepEqual(where, { id_carteira: 9, id_usuario_admin: 7 }); return null; },
    deleteMany: async ({ where }) => { assert.deepEqual(where, { id_carteira: 9, id_usuario_admin: 7 }); return { count: 0 }; },
  } });
  assert.equal((await request(app).get('/carteiras/9').set(auth)).status, 404);
  assert.equal((await request(app).delete('/carteiras/9').set(auth)).status, 404);
});
test('nao cria portador em carteira alheia', async () => {
  const app = setup({ carteira: { findFirst: async ({ where }) => {
    assert.equal(where.id_usuario_admin, 7); return null;
  } } });
  const res = await request(app).post('/portadores').set(auth).send({ id_carteira: 9, nome: 'Conta', tipo: 'conta' });
  assert.equal(res.status, 404);
});
const lancamento = { id_portador: 2, id_analitica: 1, valor: '123.45', tipo: 'saida', data_lancamento: '2026-11-07' };
test('nao cria lancamento em portador alheio', async () => {
  const app = setup({ portador: { findFirst: async ({ where }) => {
    assert.equal(where.carteira.id_usuario_admin, 7); return null;
  } } });
  assert.equal((await request(app).post('/lancamentos').set(auth).send(lancamento)).status, 404);
});
test('cria lancamento com decimal exato e retorna data sem conversao de fuso', async () => {
  const app = setup({ portador: { findFirst: async () => ({ id_portador: 2 }) },
    analitica: { findUnique: async () => ({ id_analitica: 1 }) },
    lancamento: { create: async ({ data }) => {
      assert.equal(data.valor, '123.45');
      assert.equal(data.data_lancamento.toISOString(), '2026-11-07T00:00:00.000Z');
      return { id_lancamento: 1, ...data, valor: { toNumber: () => 123.45 } };
    } } });
  const res = await request(app).post('/lancamentos').set(auth).send(lancamento);
  assert.equal(res.status, 201);
  assert.equal(res.body.data_lancamento, '2026-11-07');
  assert.equal(res.body.valor, 123.45);
});
test('validacao rejeita datas inexistentes, valores invalidos e pagamento inconsistente', () => {
  for (const patch of [{ valor: '-1' }, { valor: '1.001' }, { valor: '10000000000' },
    { data_lancamento: '2026-02-30' }, { pago: true }, { data_pagamento: '2026-11-07' }]) {
    assert.equal(lancamentoSchema.safeParse({ ...lancamento, ...patch }).success, false);
  }
  assert.equal(portadorSchema.safeParse({ id_carteira: 1, nome: 'Conta', tipo: 'conta', saldo_inicial: '-15.25' }).success, true);
});
test('login aceita hash bcrypt legado e nunca retorna senha', async () => {
  const hash = await bcrypt.hash('senha-segura', 4);
  const app = setup({ usuario: { findUnique: async () => ({ ...user, senha_hash: hash }) } });
  const res = await request(app).post('/auth/login').send({ email: user.email, senha: 'senha-segura' });
  assert.equal(res.status, 200);
  assert.equal(jwt.verify(res.body.access_token, config.SECRET_KEY).sub, '7');
  assert.equal(res.body.senha_hash, undefined);
});
test('signup faz hash e seleciona apenas campos publicos', async () => {
  const app = setup({ usuario: { create: async ({ data, select }) => {
    assert.equal(data.email, 'teste@example.com');
    assert.equal(await bcrypt.compare('senha-segura', data.senha_hash), true);
    assert.equal(select.senha_hash, undefined);
    return user;
  } } });
  const res = await request(app).post('/auth/signup').send({ nome: 'Teste', email: 'Teste@example.com', senha: 'senha-segura' });
  assert.equal(res.status, 201);
  assert.equal(res.body.senha_hash, undefined);
});
test('erros de unicidade, referencias e JSON tem respostas controladas', async () => {
  for (const code of ['P2002', 'P2003']) {
    const app = setup({ carteira: { create: async () => { throw Object.assign(new Error(), { code }); } } });
    assert.equal((await request(app).post('/carteiras').set(auth).send({ nome: 'Teste' })).status, 409);
  }
  assert.equal((await request(setup()).post('/auth/login').set('Content-Type', 'application/json').send('{')).status, 400);
});
test('configuracao recusa segredo fraco e conexao fora do MySQL', () => {
  assert.throws(() => loadConfig({ DATABASE_URL: 'mysql://localhost/test', SECRET_KEY: 'change_me' }));
  assert.throws(() => loadConfig({ DATABASE_URL: 'postgres://localhost/test', SECRET_KEY: config.SECRET_KEY }));
});
test('producao serve o frontend e mantem erros de API em JSON', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'controlperson-test-'));
  try {
    writeFileSync(join(directory, 'index.html'), '<html><body>ControlPerson</body></html>');
    const app = createApp({ db: {}, config, staticDir: directory });
    const page = await request(app).get('/wallets');
    assert.equal(page.status, 200);
    assert.match(page.text, /ControlPerson/);
    for (const path of ['/api/nao-existe', '/auth/nao-existe']) {
      const res = await request(app).get(path);
      assert.equal(res.status, 404);
      assert.match(res.headers['content-type'], /application\/json/);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
