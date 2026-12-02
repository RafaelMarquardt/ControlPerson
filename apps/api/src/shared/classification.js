// Categorias e regras comuns a cupons fiscais e importacoes de cartao.
export const categories = [
  { id: 'mercado', nome: 'Mercado' },
  { id: 'alimentacao', nome: 'Alimentação fora de casa' },
  { id: 'carro', nome: 'Carro' },
  { id: 'casa', nome: 'Casa e limpeza' },
  { id: 'saude', nome: 'Saúde' },
  { id: 'outros', nome: 'Outros / revisar' },
];

const normalize = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
const rules = [
  ['carro', /\b(GASOLINA|ETANOL|DIESEL|COMBUSTIVEL|PNEU|PNEUS|LUBRIFICANTE|OLEO MOTOR|OLEO DE MOTOR|FILTRO DE OLEO|PALHETA|ADITIVO RADIADOR)\b/],
  ['casa', /\b(DETERGENTE|SABAO|AMACIANTE|DESINFETANTE|AGUA SANITARIA|ESPONJA|LIMPADOR|ALVEJANTE|MULTIUSO)\b/],
  ['saude', /\b(PARACETAMOL|DIPIRONA|IBUPROFENO|MEDICAMENTO|CURATIVO|ANTISSEPTICO)\b/],
];
const groceries = /\b(ARROZ|FEIJAO|LEITE|CAFE|ACUCAR|FARINHA|MACARRAO|OLEO DE SOJA|OLEO SOJA|BANANA|MACA|TOMATE|CARNE|FRANGO|OVOS|QUEIJO|IOGURTE|BISCOITO)\b/;
const meals = /\b(REFEICAO|MARMITA|MARMITEX|LANCHE|HAMBURGUER|PIZZA|PRATO FEITO|ALMOCO|JANTAR)\b/;
const restaurant = /\b(RESTAURANTE|LANCHONETE|PIZZARIA|CHURRASCARIA|CAFETERIA)\b/;

export function classifyItem(item, emitente = '') {
  const text = normalize(item.descricao);
  const vendor = normalize(emitente);
  const ncm = String(item.ncm || '');
  const result = (categoria, origem_classificacao, confianca) => ({ categoria, origem_classificacao, confianca });
  for (const [category, pattern] of rules) if (pattern.test(text)) return result(category, 'descricao', 'alta');
  if (/^(271012|27101921|27101931|401110|8708)/.test(ncm)) return result('carro', 'ncm', 'alta');
  if (/^(3003|3004)/.test(ncm)) return result('saude', 'ncm', 'alta');
  if (/^3402/.test(ncm)) return result('casa', 'ncm', 'media');
  if (restaurant.test(vendor) && (/^(0[2-9]|1[0-9]|2[0-2])/.test(ncm) || groceries.test(text) || meals.test(text))) return result('alimentacao', 'estabelecimento', 'media');
  if (groceries.test(text)) return result('mercado', 'descricao', 'alta');
  // Congelados comprados em supermercado nao sao automaticamente refeicoes fora de casa.
  if (meals.test(text)) return result(/SUPERMERCADO|HIPERMERCADO/.test(vendor) ? 'mercado' : 'alimentacao', 'descricao', 'media');
  if (/^(0[2-9]|1[0-9]|2[0-2])/.test(ncm)) return result('mercado', 'ncm', 'media');
  return result('outros', 'nao_classificado', 'baixa');
}
