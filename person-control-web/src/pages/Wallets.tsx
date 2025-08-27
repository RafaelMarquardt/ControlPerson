import { useState } from "react";

type Wallet = { id: string; name: string; balance: number };

export default function Wallets() {
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [name, setName] = useState("");

  function addWallet(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setWallets(w => [...w, { id: crypto.randomUUID(), name: name.trim(), balance: 0 }]);
    setName("");
  }

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Carteiras</h2>
      </header>

      <form onSubmit={addWallet} className="flex gap-2">
        <input
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder="Nome da carteira"
          className="px-3 py-2 rounded-lg border w-full"
        />
        <button className="px-4 py-2 rounded-lg bg-blue-600 text-white">Adicionar</button>
      </form>

      {wallets.length === 0 && (
        <p className="text-gray-500">Nenhuma carteira ainda. Crie a primeira acima.</p>
      )}

      <ul className="grid gap-2">
        {wallets.map(w => (
          <li key={w.id} className="rounded-xl border p-4 bg-white shadow-sm flex items-center justify-between">
            <div>
              <p className="font-medium">{w.name}</p>
              <p className="text-gray-600">Saldo: R$ {w.balance.toFixed(2)}</p>
            </div>
            <button
              onClick={() => setWallets(ws => ws.filter(x => x.id !== w.id))}
              className="text-red-600 hover:underline"
              title="Remover"
            >
              Remover
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
