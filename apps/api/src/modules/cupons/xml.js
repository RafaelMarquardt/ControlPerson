import { XMLParser, XMLValidator } from 'fast-xml-parser';
import { fail } from '../../shared/http-error.js';
import { classifyItem } from '../../shared/classification.js';
import { cents, decimal } from '../../shared/money.js';
import { receiptDate } from './dates.js';

export function validAccessKey(key) {
  if (!/^\d{44}$/.test(key)) return false;
  let sum = 0, weight = 2;
  for (let index = 42; index >= 0; index--) { sum += Number(key[index]) * weight; weight = weight === 9 ? 2 : weight + 1; }
  const digit = 11 - sum % 11;
  return Number(key[43]) === (digit >= 10 ? 0 : digit);
}
function text(value, name, max) {
  if (typeof value !== 'string' || !value.trim() || value.length > max) throw fail(422, `Campo ${name} inválido no XML`);
  return value.trim();
}
export function parseNfce(xml) {
  if (typeof xml !== 'string' || Buffer.byteLength(xml) > 512000 || /<!DOCTYPE|<!ENTITY/i.test(xml)) throw fail(422, 'Envie um XML sem DTD, com no máximo 500 KB');
  if (XMLValidator.validate(xml) !== true) throw fail(422, 'XML inválido');
  const parsed = new XMLParser({ ignoreAttributes: false, removeNSPrefix: true, parseTagValue: false, parseAttributeValue: false }).parse(xml);
  const process = parsed.nfeProc;
  const info = process?.NFe?.infNFe;
  const protocol = process?.protNFe?.infProt;
  if (!info || Array.isArray(info) || info.ide?.mod !== '65') throw fail(422, 'Envie o XML processado (nfeProc) de uma NFC-e modelo 65');
  if (info.ide.tpAmb !== '1') throw fail(422, 'Cupons de homologação não podem virar gastos reais');
  if (!['100', '150'].includes(protocol?.cStat)) throw fail(422, 'O XML não declara uma NFC-e autorizada');
  const chave = String(info['@_Id'] || '').replace(/^NFe/, '');
  if (!validAccessKey(chave) || chave.slice(20, 22) !== '65' || protocol.chNFe !== chave) throw fail(422, 'Chave de acesso inválida ou divergente do protocolo');
  const cnpj = text(info.emit?.CNPJ, 'CNPJ', 14);
  if (!/^\d{14}$/.test(cnpj) || chave.slice(6, 20) !== cnpj) throw fail(422, 'CNPJ divergente da chave de acesso');
  const emitente = text(info.emit.xNome, 'emitente', 200);
  const uf = text(info.emit.enderEmit?.UF, 'UF', 2);
  if (!/^[A-Z]{2}$/.test(uf)) throw fail(422, 'UF inválida');
  const emission = text(info.ide.dhEmi, 'emissão', 30);
  const dataEmissao = receiptDate(emission, chave);
  const details = Array.isArray(info.det) ? info.det : info.det ? [info.det] : [];
  if (!details.length || details.length > 990) throw fail(422, 'O cupom precisa conter de 1 a 990 itens');
  const numbers = new Set();
  const itens = details.map(detail => {
    const product = detail.prod;
    if (!product || Array.isArray(product)) throw fail(422, 'Produto inválido no XML');
    const numero = Number(detail['@_nItem']);
    if (!Number.isInteger(numero) || numero <= 0 || numbers.has(numero)) throw fail(422, 'Numeração de itens inválida');
    numbers.add(numero);
    const descricao = text(product.xProd, 'descrição do item', 250);
    const quantidade = text(product.qCom, 'quantidade', 20);
    if (!/^\d{1,11}(\.\d{1,4})?$/.test(quantidade) || Number(quantidade) <= 0) throw fail(422, 'Quantidade inválida');
    const unidade = text(product.uCom, 'unidade', 10);
    const ncm = /^\d{8}$/.test(product.NCM || '') ? product.NCM : null;
    if (!['0', '1'].includes(product.indTot)) throw fail(422, 'Indicador de totalização inválido');
    const contabiliza = product.indTot === '1';
    const total = cents(product.vProd) - cents(product.vDesc || '0') + cents(product.vFrete || '0') + cents(product.vSeg || '0') + cents(product.vOutro || '0');
    if (total < 0) throw fail(422, 'Desconto superior ao valor do item');
    return { numero, descricao, ncm, quantidade, unidade, contabiliza, valor: decimal(contabiliza ? total : 0), ...classifyItem({ descricao, ncm }, emitente) };
  });
  const total = cents(info.total?.ICMSTot?.vNF);
  const totalItens = itens.reduce((sum, item) => sum + cents(item.valor), 0);
  return { chave, emitente, cnpj, uf, data_emissao: dataEmissao.toISOString(), valor_total: decimal(total), ajuste: decimal(total - totalItens), itens,
    avisos: ['Classificação sugerida por regras; revise os itens antes de salvar.', 'A autorização declarada no XML não substitui uma consulta atual à SEFAZ.', ...(total !== totalItens ? ['Existe uma diferença entre os itens e o total da nota. Ela está separada como ajuste e não foi atribuída a uma categoria.'] : [])] };
}
