import { useState } from 'react';
import { initialWallets, initialTransactions, initialInvoices } from '../data/demo';
import type { Transaction } from '../../features/transactions/types';

// Estado da previa; substituir pela integracao com a API na proxima etapa.
export function useFinanceState() {
  const [wallets, setWallets] = useState(initialWallets);
  const [transactions, setTransactions] = useState(initialTransactions);
  const [invoices, setInvoices] = useState(initialInvoices);

  function addTransaction(transaction: Transaction) {
    setTransactions(items => [transaction, ...items]);
    setWallets(items => items.map(wallet => wallet.id === transaction.walletId
      ? { ...wallet, balance: wallet.balance + transaction.amount }
      : wallet));
  }

  return { wallets, setWallets, transactions, addTransaction, invoices, setInvoices };
}
