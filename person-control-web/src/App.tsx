import { BrowserRouter, Routes, Route, Navigate, Link, useLocation } from "react-router-dom";
import Dashboard from "./pages/Dashboard";
import Wallets from "./pages/Wallets";
import Transactions from "./pages/Transactions";
import Invoices from "./pages/Invoices";

function Tabs() {
  const { pathname } = useLocation();
  const tab = (to: string, label: string) => (
    <Link
      to={to}
      className={`px-3 py-2 rounded-lg ${pathname === to ? "bg-blue-600 text-white" : "bg-gray-200"}`}
    >
      {label}
    </Link>
  );
  return (
    <nav className="flex gap-2 p-4 bg-gray-100">
      {tab("/", "Dashboard")}
      {tab("/wallets", "Carteiras")}
      {tab("/transactions", "Lançamentos")}
      {tab("/invoices", "Faturas")}
    </nav>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-gray-50">
        <header className="p-4 border-b bg-white shadow-sm">
          <h1 className="text-2xl font-bold">Person Control (Web)</h1>
        </header>
        <Tabs />
        <main className="p-4 max-w-5xl mx-auto">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/wallets" element={<Wallets />} />
            <Route path="/transactions" element={<Transactions />} />
            <Route path="/invoices" element={<Invoices />} />
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
