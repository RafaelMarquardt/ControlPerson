import { createHash } from 'node:crypto';
import { cents } from '../../shared/money.js';
import { normalize } from './classification.js';
import { fail } from '../../shared/http-error.js';

export const direction = item => item.natureza === 'estorno' ? 'entrada' : 'saida';
export const fingerprint = item => createHash('sha256').update(JSON.stringify([item.data_compra, normalize(item.descricao), item.valor, item.natureza])).digest('hex');
export const importOwner = (userId, cardId) => ({ id_usuario: userId, ...(cardId ? { id_portador: cardId } : {}) });
export async function cardFor(db, userId, cardId) {
  const card = await db.portador.findFirst({ where: { id_portador: cardId, tipo: 'cartao_credito', ativo: true, carteira: { id_usuario_admin: userId, ativo: true } } });
  if (!card) throw fail(404, 'Cartão não encontrado na sua conta');
  return card;
}
function dateOnly(value) { return value instanceof Date ? value.toISOString().slice(0, 10) : String(value).slice(0, 10); }
export function rankCandidate(item, candidate) {
  const days = Math.abs(Date.parse(dateOnly(item.data_compra)) - Date.parse(dateOnly(candidate.data_lancamento))) / 86400000;
  if (days > 3 || cents(String(candidate.valor)) !== cents(String(item.valor)) || candidate.tipo !== direction(item)) return null;
  const tokens = text => new Set(normalize(text).split(/[^A-Z0-9]+/).filter(word => word.length > 2));
  const a = tokens(item.descricao), b = tokens(candidate.descricao);
  const intersection = [...a].filter(word => b.has(word)).length;
  const union = new Set([...a, ...b]).size;
  const similar = union ? intersection / union : 0;
  return { id_lancamento: candidate.id_lancamento, descricao: candidate.descricao, valor: String(candidate.valor), data_lancamento: dateOnly(candidate.data_lancamento),
    score: Math.round(40 + (3 - days) * 10 + similar * 30), motivos: ['Mesmo cartão e valor', days === 0 ? 'Mesma data' : `${days} dia(s) de diferença`, ...(similar > .3 ? ['Descrição semelhante'] : [])] };
}
export async function suggestions(db, item, userId, cardId) {
  if (item.natureza === 'pagamento') return [];
  const date = new Date(`${dateOnly(item.data_compra)}T00:00:00Z`);
  const from = new Date(date.getTime() - 3 * 86400000), to = new Date(date.getTime() + 3 * 86400000);
  const candidates = await db.lancamento.findMany({ where: { id_portador: cardId, valor: item.valor, tipo: direction(item),
    data_lancamento: { gte: from, lte: to }, portador: { carteira: { id_usuario_admin: userId } }, conciliacao_cartao: { is: null } },
    orderBy: [{ data_lancamento: 'asc' }, { id_lancamento: 'asc' }], take: 101 });
  if (candidates.length > 100) throw fail(422, 'Há mais de 100 lançamentos com esse valor no período. Revise os lançamentos antes de conciliar.');
  return candidates.map(candidate => rankCandidate(item, candidate)).filter(Boolean).sort((a, b) => b.score - a.score || a.id_lancamento - b.id_lancamento);
}
export async function reconcile(db, userId, itemId, action) {
  return db.$transaction(async tx => {
    const item = await tx.itemExtratoCartao.findFirst({ where: { id_item: itemId, importacao: importOwner(userId) }, include: { importacao: true } });
    if (!item) throw fail(404, 'Movimento não encontrado');
    if (item.estado !== 'pendente' || item.versao !== action.versao) throw fail(409, 'Este movimento já foi alterado. Atualize a lista.');
    await cardFor(tx, userId, item.importacao.id_portador);
    const locked = await tx.itemExtratoCartao.updateMany({ where: { id_item: itemId, estado: 'pendente', versao: action.versao }, data: { versao: { increment: 1 } } });
    if (locked.count !== 1) throw fail(409, 'Outra operação já alterou este movimento');
    if (action.acao === 'ignorar') return tx.itemExtratoCartao.update({ where: { id_item: itemId }, data: { estado: 'ignorado' } });
    if (item.natureza === 'pagamento') throw fail(422, 'Pagamento de fatura não deve gerar uma nova despesa. Use ignorar.');
    let ledgerId;
    if (action.acao === 'vincular') {
      const candidate = await tx.lancamento.findFirst({ where: { id_lancamento: action.id_lancamento, id_portador: item.importacao.id_portador, portador: { carteira: { id_usuario_admin: userId } }, conciliacao_cartao: { is: null } } });
      if (!candidate || !rankCandidate(item, candidate)) throw fail(409, 'O lançamento não está disponível ou não corresponde ao cartão, valor e período');
      ledgerId = candidate.id_lancamento;
    } else {
      // Inclui também lançamentos já conciliados na busca: criar outro exige confirmação explícita.
      const date = new Date(item.data_compra);
      const existing = await tx.lancamento.findMany({ where: { id_portador: item.importacao.id_portador, valor: item.valor, tipo: direction(item),
        data_lancamento: { gte: new Date(date.getTime() - 3 * 86400000), lte: new Date(date.getTime() + 3 * 86400000) }, portador: { carteira: { id_usuario_admin: userId } } }, take: 1 });
      if ((existing.length || item.possivel_duplicidade) && !action.confirmar_novo) throw fail(409, 'Há possível duplicidade. Revise as correspondências e confirme explicitamente a criação.');
      const analitica = await tx.analitica.findUnique({ where: { id_analitica: action.id_analitica } });
      if (!analitica) throw fail(422, 'Selecione uma categoria de lançamento cadastrada');
      const created = await tx.lancamento.create({ data: { id_portador: item.importacao.id_portador, id_analitica: action.id_analitica, valor: item.valor,
        tipo: direction(item), descricao: item.descricao, data_lancamento: item.data_compra, pago: false } });
      ledgerId = created.id_lancamento;
    }
    return tx.itemExtratoCartao.update({ where: { id_item: itemId }, data: { estado: 'conciliado', id_lancamento: ledgerId, conciliado_em: new Date() } });
  }, { isolationLevel: 'Serializable' });
}
