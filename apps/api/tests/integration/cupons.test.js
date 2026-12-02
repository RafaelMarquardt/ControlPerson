import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { createApp } from '../../src/app.js';
import { parseNfce, validAccessKey } from '../../src/modules/cupons/xml.js';
import { classifyItem } from '../../src/shared/classification.js';
import { cents, decimal } from '../../src/shared/money.js';
import { validateParanaQr, parseParanaHtml, consultParana } from '../../src/modules/cupons/parana.js';

const xml = readFileSync(new URL('../fixtures/nfce.xml', import.meta.url), 'utf8');
const html = readFileSync(new URL('../fixtures/parana.html', import.meta.url), 'utf8');
const receipt = parseNfce(xml);
const url = `https://www.fazenda.pr.gov.br/nfce/qrcode?p=${receipt.chave}|2|1|1|HASH`;
const config = { TRUST_PROXY: 0, origins: [], SECRET_KEY: 'test-secret-with-at-least-32-characters', ACCESS_TOKEN_EXPIRE_MINUTES: 60 };
const authorization = id => ({ Authorization: `Bearer ${jwt.sign({}, config.SECRET_KEY, { subject: String(id), expiresIn: '1h' })}` });
function setup(cupomFiscal = {}) {
  return createApp({ db: { usuario: { findUnique: async ({ where }) => ({ id_usuario: where.id_usuario, ativo: true }) }, cupomFiscal }, config });
}
test('XML extrai itens, classifica compras mistas e separa desconto global', () => {
  assert.equal(receipt.uf, 'PR');
  assert.equal(receipt.itens.length, 4);
  assert.deepEqual(receipt.itens.map(item => item.categoria), ['mercado', 'casa', 'carro', 'outros']);
  assert.equal(receipt.valor_total, '37.50');
  assert.equal(receipt.ajuste, '-0.50');
  assert.equal(receipt.data_emissao, '2026-11-07T15:30:00.000Z');
  assert.equal(validAccessKey(receipt.chave), true);
});
test('classificacao considera contexto sem colocar todo supermercado em alimentos', () => {
  assert.equal(classifyItem({ descricao: 'OLEO DE SOJA' }).categoria, 'mercado');
  assert.equal(classifyItem({ descricao: 'OLEO MOTOR' }).categoria, 'carro');
  assert.equal(classifyItem({ descricao: 'PIZZA' }, 'SUPERMERCADO EXEMPLO').categoria, 'mercado');
  assert.equal(classifyItem({ descricao: 'CAFE' }, 'RESTAURANTE EXEMPLO').categoria, 'alimentacao');
  assert.equal(classifyItem({ descricao: 'DETERGENTE' }, 'SUPERMERCADO EXEMPLO').categoria, 'casa');
  assert.equal(classifyItem({ descricao: 'XYZ' }).confianca, 'baixa');
});
test('valores em centavos preservam desconto, frete e arredondamento', () => {
  assert.equal(decimal(cents('0.10') + cents('0.20')), '0.30');
  const itemDiscount = parseNfce(xml.replace('<vProd>10.00</vProd>', '<vProd>10.00</vProd><vDesc>1.00</vDesc><vFrete>0.25</vFrete>'));
  assert.equal(itemDiscount.itens[0].valor, '9.25');
  const ignored = parseNfce(xml.replace('<indTot>1</indTot>', '<indTot>0</indTot>'));
  assert.equal(ignored.itens[0].valor, '0.00');
  assert.equal(ignored.itens[0].contabiliza, false);
});
test('XML rejeita entidades, homologacao, documentos sem protocolo e dados inconsistentes', () => {
  for (const invalid of [
    '<!DOCTYPE root [<!ENTITY x SYSTEM "file:///etc/passwd">]>' + xml,
    xml.replace('<tpAmb>1</tpAmb>', '<tpAmb>2</tpAmb>'),
    xml.replace('<mod>65</mod>', '<mod>55</mod>'),
    xml.replace('<cStat>100</cStat>', '<cStat>101</cStat>'),
    xml.replace('2026-11-07T12:30:00-03:00', '2026-11-31T12:30:00-03:00'),
    xml.replace('2026-11-07T12:30:00-03:00', '2026-10-07T12:30:00-03:00'),
    xml.replace('<vProd>10.00</vProd>', '<vProd>-10</vProd>'),
    xml.replace('nItem="2"', 'nItem="1"'),
    xml.replace('<CNPJ>12345678000195</CNPJ>', '<CNPJ>00000000000000</CNPJ>'),
    xml.replace('Id="NFe' + receipt.chave, 'Id="NFe' + receipt.chave.slice(0, -1) + '0'),
    '<not-closed>',
  ]) assert.throws(() => parseNfce(invalid));
});
test('QR aceita apenas portal oficial, modelo 65, PR e producao', () => {
  assert.equal(validateParanaQr(url).chave, receipt.chave);
  for (const invalid of [
    url.replace('www.fazenda.pr.gov.br', '127.0.0.1'),
    url.replace('www.fazenda.pr.gov.br', 'www.fazenda.pr.gov.br.evil.test'),
    url.replace('https://', 'file://'),
    url.replace('/nfce/qrcode', '/outro'),
    url.replace('|2|1|', '|2|2|'),
    url.replace('|2|1|', '|8|1|'),
  ]) assert.throws(() => validateParanaQr(invalid));
});
test('parser do PR confere chave e emitente e detecta captcha e cancelamento', () => {
  const result = parseParanaHtml(html, receipt.chave);
  assert.equal(result.valor_total, '37.50');
  assert.equal(result.itens.length, 4);
  assert.equal(result.ajuste, '-0.50');
  assert.throws(() => parseParanaHtml(html, '0'.repeat(44)));
  assert.throws(() => parseParanaHtml('<html>captcha</html>', receipt.chave), /verificação humana/);
  assert.throws(() => parseParanaHtml(html.replace('SUPERMERCADO EXEMPLO', 'NFC-e cancelada'), receipt.chave));
});
test('consulta controla redirecionamentos, timeout e tamanho da resposta', async () => {
  const result = await consultParana(url, async () => new Response(html, { headers: { 'content-type': 'text/html' } }));
  assert.equal(result.chave, receipt.chave);
  await assert.rejects(() => consultParana(url, async () => new Response(null, { status: 302, headers: { location: 'http://127.0.0.1/internal' } })));
  await assert.rejects(() => consultParana(url, async () => { throw new Error('network'); }), /acessar a SEFAZ/);
  await assert.rejects(() => consultParana(url, async () => new Response('x'.repeat(1500001), { headers: { 'content-type': 'text/html' } })), /limite/);
});
async function preview(app, id = 7) {
  const response = await request(app).post('/api/cupons/prever').set(authorization(id)).send({ xml });
  assert.equal(response.status, 200);
  return response.body;
}
test('cupons exigem login e listam somente os dados do usuario', async () => {
  const app = setup({ findMany: async ({ where, take }) => { assert.equal(where.id_usuario, 7); assert.equal(take, 50); return []; } });
  assert.equal((await request(app).get('/cupons')).status, 401);
  assert.equal((await request(app).get('/cupons').set(authorization(7))).status, 200);
});
test('salva cupom e itens atomicamente com revisao manual', async () => {
  const app = setup({ create: async ({ data }) => {
    assert.equal(data.id_usuario, 7);
    assert.equal(data.itens.create[3].categoria, 'casa');
    assert.equal(data.itens.create[3].origem_classificacao, 'manual');
    return { id_cupom: 1, ...data, itens: data.itens.create };
  } });
  const result = await preview(app);
  const categorias = result.cupom.itens.map(item => ({ numero: item.numero, categoria: item.numero === 4 ? 'casa' : item.categoria }));
  const saved = await request(app).post('/cupons').set(authorization(7)).send({ token: result.token, categorias });
  assert.equal(saved.status, 201);
  assert.equal(saved.body.id_cupom, 1);
});
test('rejeita previa de outro usuario, vencida e categorias incompletas', async () => {
  const app = setup();
  const result = await preview(app);
  const categorias = result.cupom.itens.map(item => ({ numero: item.numero, categoria: item.categoria }));
  assert.equal((await request(app).post('/cupons').set(authorization(8)).send({ token: result.token, categorias })).status, 422);
  assert.equal((await request(app).post('/cupons').set(authorization(7)).send({ token: result.token, categorias: categorias.slice(1) })).status, 422);
  const expired = jwt.sign({ cupom: result.cupom }, config.SECRET_KEY, { issuer: 'controlperson-cupons', audience: '7', expiresIn: -1 });
  assert.equal((await request(app).post('/cupons').set(authorization(7)).send({ token: expired, categorias })).status, 422);
});
test('cupom repetido retorna 409 sem criar novos lancamentos', async () => {
  const app = setup({ create: async () => { throw Object.assign(new Error('duplicate'), { code: 'P2002' }); } });
  const result = await preview(app);
  const response = await request(app).post('/cupons').set(authorization(7)).send({ token: result.token, categorias: result.cupom.itens.map(item => ({ numero: item.numero, categoria: item.categoria })) });
  assert.equal(response.status, 409);
});
