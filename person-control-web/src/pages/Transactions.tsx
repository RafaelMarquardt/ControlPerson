import { useMemo, useState } from "react";

type Tx = { id: string; description: string; amount: number; date: string; walletId?: string };

export default function Transactions() {
  const [txs, setTxs] = useState<Tx[]>([]);
  const [form, setForm] = useState({ description: "", amount: "", date: "" });

  function addTx(e: React.FormEvent) {
    e.preventDefault();
    const value = Number(form.amount.replace(",", "."));
    if (!form.description.trim() || !form.date || Number.isNaN(value)) return;

    setTxs(t => [
      { id: crypto.randomUUID(), description: form.description.trim(), amount: value, date: form.date },
      ...t,
    ]);

    setForm({ description: "", amount: "", date: "" });
  }

  const totalMonth = useMemo(
    () => txs.reduce((acc, t) => acc + t.amount, 0),
    [txs]
  );

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Lançamentos</h2>
        <div className="text-sm text-gray-700">
          Total: <span className={totalMonth >= 0 ? "text-green-600" : "text-red-600"}>
            R$ {totalMonth.toFixed(2)}
          </span>
        </div>
      </header>

      <form onSubmit={addTx} className="grid gap-2 sm:grid-cols-4">
        <input
          className="px-3 py-2 rounded-lg border sm:col-span-2"
          placeholder="Descrição"
          value={form.description}
          onChange={e => setForm({ ...form, description: e.target.value })}
        />
        <input
          className="px-3 py-2 rounded-lg border"
          placeholder="Valor (ex.: -50 ou 120.90)"
          value={form.amount}
          onChange={e => setForm({ ...form, amount: e.target.value })}
        />
        <input
          type="date"
          className="px-3 py-2 rounded-lg border"
          value={form.date}
          onChange={e => setForm({ ...form, date: e.target.value })}
        />
        <div className="sm:col-span-4">
          <button className="px-4 py-2 rounded-lg bg-blue-600 text-white">Adicionar</button>
        </div>
      </form>

      {txs.length === 0 && <p className="text-gray-500">Nenhum lançamento ainda.</p>}

      <ul className="grid gap-2">
        {txs.map(t => (
          <li key={t.id} className="rounded-xl border p-3 bg-white shadow-sm flex items-center justify-between">
            <div>
              <p className="font-medium">{t.description}</p>
              <p className="text-gray-500 text-sm">{new Date(t.date).toLocaleDateString()}</p>
            </div>
            <p className={t.amount >= 0 ? "text-green-600 font-medium" : "text-red-600 font-medium"}>
              R$ {t.amount.toFixed(2)}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
