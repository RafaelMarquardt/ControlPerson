import { useState } from "react";

type Invoice = { id: string; card: string; due: string; amount: number; paid: boolean };

export default function Invoices() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [form, setForm] = useState({ card: "", due: "", amount: "" });

  function addInvoice(e: React.FormEvent) {
    e.preventDefault();
    const value = Number(form.amount.replace(",", "."));
    if (!form.card.trim() || !form.due || Number.isNaN(value)) return;

    setInvoices(v => [
      { id: crypto.randomUUID(), card: form.card.trim(), due: form.due, amount: value, paid: false },
      ...v,
    ]);
    setForm({ card: "", due: "", amount: "" });
  }

  function togglePaid(id: string) {
    setInvoices(v => v.map(i => i.id === id ? { ...i, paid: !i.paid } : i));
  }

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Faturas</h2>
      </header>

      <form onSubmit={addInvoice} className="grid gap-2 sm:grid-cols-4">
        <input
          className="px-3 py-2 rounded-lg border"
          placeholder="Cartão"
          value={form.card}
          onChange={e => setForm({ ...form, card: e.target.value })}
        />
        <input
          type="date"
          className="px-3 py-2 rounded-lg border"
          value={form.due}
          onChange={e => setForm({ ...form, due: e.target.value })}
        />
        <input
          className="px-3 py-2 rounded-lg border"
          placeholder="Valor"
          value={form.amount}
          onChange={e => setForm({ ...form, amount: e.target.value })}
        />
        <div>
          <button className="px-4 py-2 rounded-lg bg-blue-600 text-white w-full">Adicionar</button>
        </div>
      </form>

      {invoices.length === 0 && <p className="text-gray-500">Nenhuma fatura ainda.</p>}

      <ul className="grid gap-2">
        {invoices.map(i => (
          <li key={i.id} className="rounded-xl border p-3 bg-white shadow-sm flex items-center justify-between">
            <div>
              <p className="font-medium">{i.card}</p>
              <p className="text-gray-500 text-sm">Venc.: {new Date(i.due).toLocaleDateString()}</p>
            </div>
            <div className="flex items-center gap-4">
              <p className="font-medium">R$ {i.amount.toFixed(2)}</p>
              <button
                onClick={() => togglePaid(i.id)}
                className={`px-3 py-1 rounded-lg text-sm ${
                  i.paid ? "bg-green-100 text-green-700" : "bg-gray-200 text-gray-800"
                }`}
              >
                {i.paid ? "Paga" : "Marcar paga"}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
