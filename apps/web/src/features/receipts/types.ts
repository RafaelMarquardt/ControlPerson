export type Category = 'mercado' | 'alimentacao' | 'carro' | 'casa' | 'saude' | 'outros';
export const categoryNames: Record<Category, string> = { mercado: 'Mercado', alimentacao: 'Alimentação fora de casa', carro: 'Carro', casa: 'Casa e limpeza', saude: 'Saúde', outros: 'Outros / revisar' };
export type ReceiptItem = { numero: number; descricao: string; ncm: string | null; quantidade: string; unidade: string; valor: string; contabiliza: boolean; categoria: Category; origem_classificacao: string; confianca: string };
export type Receipt = { id_cupom?: number; chave: string; emitente: string; cnpj: string; uf: string; data_emissao: string; valor_total: string; ajuste: string; itens: ReceiptItem[]; avisos?: string[] };
export type Preview = { cupom: Receipt; token: string };
