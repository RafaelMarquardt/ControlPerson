import { load } from 'cheerio';
import { fail } from '../../shared/http-error.js';
import { validAccessKey } from './xml.js';
import { classifyItem } from '../../shared/classification.js';
import { cents, decimal } from '../../shared/money.js';
import { receiptDate } from './dates.js';

const hosts = new Set(['www.fazenda.pr.gov.br', 'www.nfce.fazenda.pr.gov.br', 'nfce.fazenda.pr.gov.br', 'www.nfce.sefa.pr.gov.br', 'nfce.sefa.pr.gov.br', 'www.dfeportal.fazenda.pr.gov.br']);
function officialUrl(value) {
  let url;
  try { url = new URL(value); } catch { throw fail(422, 'Link de QR Code inválido'); }
  if (!['http:', 'https:'].includes(url.protocol) || !hosts.has(url.hostname) || url.username || url.password || url.port || !/^\/(nfce\/(qrcode|consulta)(\/|$)|dfe-portal\/rest\/servico\/consultaNFCe$)/i.test(url.pathname)) throw fail(422, 'Use o link oficial do QR Code de uma NFC-e do Paraná');
  url.protocol = 'https:';
  url.hash = '';
  return url;
}
export function validateParanaQr(value) {
  const url = officialUrl(value);
  const parts = url.searchParams.get('p')?.split('|');
  const chave = parts?.[0] || url.searchParams.get('chNFe');
  const ambiente = parts?.[2] || url.searchParams.get('tpAmb');
  if (!validAccessKey(chave || '') || !chave.startsWith('41') || chave.slice(20, 22) !== '65') throw fail(422, 'O QR Code precisa conter uma chave válida de NFC-e do Paraná');
  if (ambiente !== '1') throw fail(422, 'Utilize um cupom emitido em produção');
  if (parts && !['2', '3'].includes(parts[1])) throw fail(422, 'Versão de QR Code não suportada');
  return { url, chave };
}
function brazilianMoney(value) {
  const match = String(value).replace(/\s/g, '').match(/(?:R\$)?([\d.]+,\d{2})/);
  if (!match) throw fail(422, 'Não foi possível identificar os valores do cupom no portal');
  return decimal(cents(match[1].replaceAll('.', '').replace(',', '.')));
}
export function parseParanaHtml(html, chave) {
  const $ = load(html);
  const body = $('body').text().replace(/\s+/g, ' ');
  if (/nota (?:fiscal )?(?:cancelada|denegada)|NFC-?e cancelada|SEM VALOR FISCAL|ambiente de homologa/i.test(body)) throw fail(422, 'O portal informa um documento cancelado, denegado ou de teste');
  const rows = $('#tabResult tr').filter((_index, row) => $(row).find('.txtTit').length > 0);
  if (!rows.length) {
    if (/captcha|verifique que voc[eê]|n[aã]o sou um rob[oô]/i.test(html)) throw fail(422, 'A SEFAZ solicitou verificação humana. Abra o QR Code no portal ou importe o XML.');
    throw fail(422, 'A SEFAZ não retornou os itens no formato esperado. Confira o link ou importe o XML.');
  }
  const pageKey = $('.chave').text().replace(/\D/g, '') || (body.match(/\b(?:\d{4}\s*){11}\b/)?.[0] || '').replace(/\D/g, '');
  if (pageKey !== chave) throw fail(422, 'A chave retornada pelo portal diverge do QR Code');
  if (!/Protocolo de autoriza[cç][aã]o|uso autorizado|autoriza[dc][ao]/i.test(body)) throw fail(422, 'Não foi possível confirmar a autorização informada pelo portal');
  const emitente = $('#u20, .txtTopo').first().text().trim();
  const cnpj = (body.match(/CNPJ\s*:\s*(\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2})/i)?.[1] || '').replace(/\D/g, '');
  if (!emitente || emitente.length > 200 || cnpj !== chave.slice(6, 20)) throw fail(422, 'Não foi possível conferir o emitente da NFC-e');
  const emission = body.match(/Emiss[aã]o\s*:\s*(\d{2})\/(\d{2})\/(\d{4})\s+(\d{2}):(\d{2}):(\d{2})(?:\s*([+-]\d{2}:\d{2}))?/i);
  if (!emission) throw fail(422, 'Data de emissão não encontrada no portal');
  const [, d, m, y, h, min, sec, offset] = emission;
  // Cupons antigos podem trazer o offset explicitamente. PR utiliza America/Sao_Paulo.
  if (!offset && Number(y) < 2020) throw fail(422, 'Cupom antigo sem fuso horário explícito: importe o XML');
  const date = receiptDate(`${y}-${m}-${d}T${h}:${min}:${sec}${offset || '-03:00'}`, chave);
  const itens = rows.toArray().map((row, index) => {
    const element = $(row);
    const descricao = element.find('.txtTit').first().text().trim();
    const quantidade = element.find('.Rqtd').text().replace(/.*?:/, '').trim().replace(',', '.');
    const unidade = element.find('.RUN').text().replace(/.*?:/, '').trim();
    const valor = brazilianMoney(element.find('.valor').first().text());
    if (!descricao || descricao.length > 250 || !/^\d{1,11}(\.\d{1,4})?$/.test(quantidade) || Number(quantidade) <= 0 || !unidade || unidade.length > 10) throw fail(422, 'Formato dos itens não reconhecido; importe o XML');
    return { numero: index + 1, descricao, ncm: null, quantidade, unidade, valor, contabiliza: true, ...classifyItem({ descricao }, emitente) };
  });
  if (itens.length > 990) throw fail(422, 'Quantidade de itens acima do limite');
  const totalText = $('#totalNota .totalNumb.txtMax').first().text() || $('.totalNumb.txtMax').first().text();
  const valor_total = brazilianMoney(totalText);
  const subtotal = itens.reduce((sum, item) => sum + cents(item.valor), 0);
  const ajuste = decimal(cents(valor_total) - subtotal);
  return { chave, emitente, cnpj, uf: 'PR', data_emissao: date.toISOString(), valor_total, ajuste, itens,
    avisos: ['Classificação sugerida por descrição e estabelecimento; revise os itens.', ...(cents(ajuste, true) !== 0 ? ['Descontos ou acréscimos do cupom estão separados como ajuste, sem categoria atribuída.'] : [])] };
}
export async function consultParana(value, fetcher = fetch) {
  const validated = validateParanaQr(value);
  let url = validated.url;
  const signal = AbortSignal.timeout(15000);
  for (let redirect = 0; redirect <= 4; redirect++) {
    let response;
    try { response = await fetcher(url, { redirect: 'manual', signal, headers: { Accept: 'text/html', 'User-Agent': 'ControlPerson/1.0 NFCe consumer consultation' } }); }
    catch { throw fail(502, 'Não foi possível acessar a SEFAZ-PR. Tente novamente mais tarde.'); }
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      await response.body?.cancel();
      const location = response.headers.get('location');
      if (!location) throw fail(502, 'Redirecionamento inválido da SEFAZ');
      url = officialUrl(new URL(location, url).href);
      continue;
    }
    if (!response.ok || !response.headers.get('content-type')?.includes('text/html')) { await response.body?.cancel(); throw fail(502, 'Consulta indisponível no portal da SEFAZ-PR'); }
    const reader = response.body.getReader();
    const chunks = []; let size = 0;
    try {
      while (true) {
        const { done, value: chunk } = await reader.read();
        if (done) break;
        size += chunk.byteLength;
        if (size > 1500000) { await reader.cancel(); throw fail(502, 'Resposta do portal acima do limite'); }
        chunks.push(chunk);
      }
    } catch (error) { if (error.status) throw error; throw fail(502, 'A consulta à SEFAZ foi interrompida'); }
    return parseParanaHtml(Buffer.concat(chunks).toString('utf8'), validated.chave);
  }
  throw fail(502, 'Excesso de redirecionamentos na consulta');
}
