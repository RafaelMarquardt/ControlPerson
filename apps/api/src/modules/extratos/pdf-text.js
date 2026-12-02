import { fail } from '../../shared/http-error.js';
import { classifyCard, banks, normalize } from './classification.js';
import { cents, decimal } from '../../shared/money.js';
import { z } from 'zod';

const months = { JAN: 1, FEV: 2, MAR: 3, ABR: 4, MAI: 5, JUN: 6, JUL: 7, AGO: 8, SET: 9, OUT: 10, NOV: 11, DEZ: 12 };
const datePattern = /^(\d{1,2})\s*(?:[\/.\-]\s*(\d{1,2})|\s*([A-Z]{3})\.?)\s*(?:[\/.\-]?\s*(\d{4}))?(?:\s+|$)/;
function parseDate(match, reference) {
  const month = match[2] ? Number(match[2]) : months[match[3]];
  const year = match[4] ? Number(match[4]) : Number(reference.slice(0, 4)) - (month > Number(reference.slice(5, 7)) ? 1 : 0);
  const value = `${year}-${String(month).padStart(2, '0')}-${match[1].padStart(2, '0')}`;
  if (!z.iso.date().safeParse(value).success) return null;
  return value;
}
export function parseStatementText({ texto, banco, referencia }) {
  if (!banks.includes(banco) || !/^\d{4}-(0[1-9]|1[0-2])$/.test(referencia)) throw fail(422, 'Banco ou mês de referência inválido');
  if (typeof texto !== 'string' || texto.length > 350000) throw fail(422, 'Texto do PDF acima do limite');
  const lines = texto.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const itens = [], nao_reconhecidas = [];
  for (let index = 0; index < lines.length; index++) {
    let line = normalize(lines[index]);
    const date = line.match(datePattern);
    if (!date) continue;
    let rest = line.slice(date[0].length).trim();
    const amountPattern = /(?:R\$\s*)?([-−]?\s*\(?\d[\d.,]*[.,]\d{2}\)?)(?:\s*([CD]))?\s*$/;
    if (!amountPattern.test(rest) && index + 1 < lines.length && !datePattern.test(normalize(lines[index + 1])) && rest.length < 250) {
      const combined = `${rest} ${lines[index + 1]}`;
      if (amountPattern.test(combined)) { rest = combined; line = `${line} ${lines[++index]}`; }
    }
    const amount = rest.match(amountPattern);
    const data_compra = parseDate(date, referencia);
    const descricao = amount ? rest.slice(0, amount.index).trim() : '';
    if (!amount || !data_compra || !descricao || descricao.length > 250 || /^(VENCIMENTO|TOTAL|SALDO ANTERIOR|LIMITE DISPONIVEL)\b/.test(descricao)) { nao_reconhecidas.push(line.slice(0, 300)); continue; }
    const negative = /[-−(]/.test(amount[1]) || amount[2] === 'C';
    let value = amount[1].replace(/[-−()\s]/g, '');
    value = value.includes(',') ? value.replaceAll('.', '').replace(',', '.') : value;
    try {
      const valor = decimal(cents(value));
      if (cents(valor) === 0) { nao_reconhecidas.push(line.slice(0, 300)); continue; }
      itens.push({ numero: itens.length + 1, data_compra, descricao, valor, ...classifyCard(descricao, negative) });
    } catch { nao_reconhecidas.push(line.slice(0, 300)); }
    if (itens.length > 500) throw fail(422, 'Importe no máximo 500 movimentos por vez');
  }
  return { itens, nao_reconhecidas: nao_reconhecidas.slice(0, 30), total_nao_reconhecidas: nao_reconhecidas.length,
    avisos: ['Confira cada movimento e o total: o leitor de PDF é heurístico e os layouts dos bancos ainda precisam ser validados com faturas reais.', 'Datas sem ano usam a referência informada; meses posteriores à referência usam o ano anterior.', 'Parcelas permanecem como aparecem na fatura. Não são criadas parcelas futuras automaticamente.'] };
}
