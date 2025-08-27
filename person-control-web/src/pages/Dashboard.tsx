export default function Dashboard() {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {[
        { label: "Saldo Total", value: "R$ 0,00" },
        { label: "Carteiras", value: "0" },
        { label: "Lançamentos (mês)", value: "0" },
      ].map((c) => (
        <div key={c.label} className="rounded-xl border p-4 bg-white shadow-sm">
          <p className="text-gray-500">{c.label}</p>
          <p className="text-xl font-semibold">{c.value}</p>
        </div>
      ))}
    </div>
  );
}
