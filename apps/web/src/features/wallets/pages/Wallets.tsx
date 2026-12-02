import { useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import Icon from '../../../shared/ui/Icon';
import type { Wallet } from '../types';
import { money } from '../../../shared/lib/format';

export default function Wallets({ wallets, setWallets }: { wallets: Wallet[]; setWallets: Dispatch<SetStateAction<Wallet[]>> }) {
  const [name, setName] = useState('');
  const [kind, setKind] = useState('Conta corrente');
  const [balance, setBalance] = useState('');
  const [error, setError] = useState('');
  function addWallet(event: React.FormEvent) {
    event.preventDefault();
    const amount = Number(balance.replace(',', '.'));
    if (!name.trim() || !Number.isFinite(amount)) { setError('Confira o nome e o saldo informado.'); return; }
    setWallets(items => [...items, { id: crypto.randomUUID(), name: name.trim(), kind, balance: amount }]);
    setName(''); setBalance(''); setError('');
  }
  return <>
    <div className="page-heading"><div><p className="eyebrow">CADA PLANO TEM SEU LUGAR</p><h1>Suas <span>carteiras.</span></h1><p className="page-description">Organize suas contas e saiba onde seu dinheiro está.</p></div><span className="heading-counter">{wallets.length} carteiras no seu espaço</span></div>
    <div className="wallet-summary"><span className="stat-icon income-icon"><Icon name="wallet" size={24} /></span><div><span>Saldo total das carteiras</span><strong>{money(wallets.reduce((sum, item) => sum + item.balance, 0))}</strong></div><span className="subtle">Um lugar para ver o todo.</span></div>
    <section className="panel form-panel"><div className="panel-heading"><div><h2>Uma nova carteira</h2><p>Separe suas contas, reservas ou o dinheiro do dia a dia.</p></div><Icon name="plus" /></div><form onSubmit={addWallet} className="entry-form wallet-form"><label>Nome da carteira<input required maxLength={100} placeholder="Ex.: minha reserva" value={name} onChange={event => setName(event.target.value)} /></label><label>Tipo<select value={kind} onChange={event => setKind(event.target.value)}><option>Conta corrente</option><option>Reserva</option><option>Dinheiro</option><option>Investimentos</option></select></label><label>Saldo inicial (R$)<input inputMode="decimal" placeholder="0,00" value={balance} onChange={event => setBalance(event.target.value)} /></label><button className="button primary" type="submit"><Icon name="plus" size={18} />Criar carteira</button></form>{error && <p className="form-error" role="alert">{error}</p>}</section>
    <div className="section-toolbar"><div className="section-title"><h2>Minhas carteiras</h2><span className="count-badge">{wallets.length}</span></div><span className="subtle">Organização que faz sentido para você</span></div>
    <div className="wallet-grid">{wallets.map((wallet, index) => <article key={wallet.id} className={`wallet-card wallet-tone-${index % 3}`}><div className="wallet-card-top"><span className="wallet-symbol"><Icon name={wallet.kind === 'Reserva' ? 'leaf' : 'wallet'} size={23} /></span><span className="wallet-kind">{wallet.kind}</span></div><h2>{wallet.name}</h2><span className="wallet-balance-label">Saldo disponível</span><strong className="wallet-balance">{money(wallet.balance)}</strong><div className="wallet-card-bottom"><span><span className="status-dot" />Carteira ativa</span><button type="button" className="icon-button" aria-label={`Remover ${wallet.name}`} onClick={() => { if (window.confirm(`Remover a carteira “${wallet.name}” desta prévia?`)) setWallets(items => items.filter(item => item.id !== wallet.id)); }}><Icon name="trash" size={17} /></button></div></article>)}</div>
    {!wallets.length && <div className="panel empty-state"><Icon name="wallet" size={32} /><h2>Seu primeiro passo começa aqui.</h2><p>Crie uma carteira no formulário acima.</p></div>}
  </>;
}
