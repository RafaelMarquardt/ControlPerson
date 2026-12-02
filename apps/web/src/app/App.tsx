import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import AppLayout from './layouts/AppLayout';
import { useFinanceState } from './state/useFinanceState';
import Dashboard from '../features/dashboard/pages/Dashboard';
import Wallets from '../features/wallets/pages/Wallets';
import Transactions from '../features/transactions/pages/Transactions';
import Invoices from '../features/invoices/pages/Invoices';
import Receipts from '../features/receipts/pages/Receipts';
import Statements from '../features/statements/pages/Statements';

export default function App() {
  const { wallets, setWallets, transactions, addTransaction, invoices, setInvoices } = useFinanceState();
  return <BrowserRouter>
    <AppLayout>
      <Routes>
        <Route path="/" element={<Dashboard wallets={wallets} transactions={transactions} invoices={invoices} />} />
        <Route path="/wallets" element={<Wallets wallets={wallets} setWallets={setWallets} />} />
        <Route path="/transactions" element={<Transactions transactions={transactions} wallets={wallets} onAdd={addTransaction} />} />
        <Route path="/invoices" element={<Invoices invoices={invoices} setInvoices={setInvoices} />} />
        <Route path="/receipts" element={<Receipts />} />
        <Route path="/statements" element={<Statements />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppLayout>
  </BrowserRouter>;
}
