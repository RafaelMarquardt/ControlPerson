import type { Category } from '../receipts/types';
export type StatementRow = { numero: number; data_compra: string; descricao: string; valor: string; natureza: 'compra' | 'encargo' | 'estorno' | 'pagamento'; categoria: Category; selected?: boolean; possivel_duplicidade?: boolean };
export type Analysis = { itens: StatementRow[]; avisos: string[]; nao_reconhecidas: string[]; total_nao_reconhecidas: number };
export type StatementPreview = { token: string; itens: StatementRow[]; diferenca: string; total_fatura: string };
export type ImportedRow = StatementRow & { id_item: number; estado: string; versao: number; id_lancamento: number | null };
export type Statement = { id_importacao: number; nome_arquivo: string; banco: string; referencia: string; total_fatura: string; portador: { nome: string }; itens?: ImportedRow[]; _count?: { itens: number } };
export type Candidate = { id_lancamento: number; descricao: string; valor: string; data_lancamento: string; score: number; motivos: string[] };
