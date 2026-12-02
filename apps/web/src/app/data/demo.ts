import type { Wallet } from '../../features/wallets/types';
import type { Transaction } from '../../features/transactions/types';
import type { Invoice } from '../../features/invoices/types';
import { today } from '../../shared/lib/format';

const day = (value: number) => `${today().slice(0, 7)}-${String(value).padStart(2, '0')}`;
export const initialWallets: Wallet[] = [
  { id: 'w1', name: 'Conta principal', balance: 6850, kind: 'Conta corrente' },
  { id: 'w2', name: 'Reserva de emergência', balance: 12400, kind: 'Reserva' },
  { id: 'w3', name: 'Dia a dia', balance: 350, kind: 'Dinheiro' },
];
export const initialTransactions: Transaction[] = [
  { id: 't1', description: 'Salário', amount: 7200, date: day(5), category: 'Salário', walletId: 'w1' },
  { id: 't2', description: 'Mercado da semana', amount: -286.9, date: day(6), category: 'Alimentação', walletId: 'w1' },
  { id: 't3', description: 'Internet', amount: -119.9, date: day(6), category: 'Casa', walletId: 'w1' },
  { id: 't4', description: 'Café com amigos', amount: -48, date: day(7), category: 'Lazer', walletId: 'w3' },
  { id: 't5', description: 'Projeto freelance', amount: 1450, date: day(7), category: 'Trabalho', walletId: 'w1' },
];
export const initialInvoices: Invoice[] = [
  { id: 'i1', card: 'Cartão principal', due: day(15), amount: 1248.6, paid: false },
  { id: 'i2', card: 'Cartão de compras', due: day(20), amount: 426.8, paid: false },
];
