import { classifyItem } from '../../shared/classification.js';

export const banks = ['nubank', 'mercado_pago', 'banco_do_brasil', 'inter'];
export const normalize = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();
export function classifyCard(description, negative = false) {
  const text = normalize(description);
  let natureza = negative ? 'estorno' : 'compra';
  if (/\b(PAGAMENTO (RECEBIDO|DE FATURA|DA FATURA|EFETUADO|EM)|PGTO FATURA|PAGTO FATURA|PAGAMENTO ONLINE)\b/.test(text)) natureza = 'pagamento';
  else if (/\b(ESTORNO|DEVOLUCAO|CASHBACK|CREDITO DE AJUSTE)\b/.test(text)) natureza = 'estorno';
  else if (!negative && /\b(IOF|JUROS|MULTA|TARIFA|ANUIDADE|ENCARGOS)\b/.test(text)) natureza = 'encargo';
  let categoria = classifyItem({ descricao: description }).categoria;
  if (/\b(SUPERMERCADO|HIPERMERCADO|SUPERMERCADOS|ATACADAO|ASSAI)\b/.test(text)) categoria = 'mercado';
  else if (/\b(IFOOD|IFD|RESTAURANTE|LANCHONETE|PIZZARIA|PADARIA)\b/.test(text)) categoria = 'alimentacao';
  else if (/\b(POSTO|AUTOPECAS|OFICINA|ESTACIONAMENTO|PEDAGIO)\b/.test(text)) categoria = 'carro';
  else if (/\b(FARMACIA|DROGARIA|DROGASIL|RAIA)\b/.test(text)) categoria = 'saude';
  return { natureza, categoria };
}
