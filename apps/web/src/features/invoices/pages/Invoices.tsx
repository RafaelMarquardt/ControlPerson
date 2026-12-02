import { useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import Icon from '../../../shared/ui/Icon';
import type { Invoice } from '../types';
import { money, dateLabel, today } from '../../../shared/lib/format';

export default function Invoices({ invoices, setInvoices }: { invoices: Invoice[]; setInvoices: Dispatch<SetStateAction<Invoice[]>> }) {
  const [form, setForm] = useState({ card: '', due: '', amount: '' });
  const [filter, setFilter] = useState('all');
  const [error, setError] = useState('');
  function addInvoice(event: React.FormEvent) {
    event.preventDefault();
    const value = Number(form.amount.replace(',', '.'));
    if (!form.card.trim() || !form.due || !Number.isFinite(value) || value <= 0) { setError('Informe o cartão, o vencimento e um valor maior que zero.'); return; }
    setInvoices(items => [{ id: crypto.randomUUID(), card: form.card.trim(), due: form.due, amount: value, paid: false }, ...items]);
    setForm({ card: '', due: '', amount: '' }); setError('');
  }
  const pending = invoices.filter(item => !item.paid);
  const shown = invoices.filter(item => filter === 'all' || (filter === 'paid' ? item.paid : !item.paid)).sort((a, b) => a.due.localeCompare(b.due));
  return <>
    <div className="page-heading"><div><p className="eyebrow">MAIS PREVISIBILIDADE, MENOS SURPRESAS</p><h1>Faturas <span>sob controle.</span></h1><p className="page-description">Veja o que vem pela frente e cuide de cada vencimento.</p></div><a className="button primary" href="#invoice-form"><Icon name="plus" size={18} />Nova fatura</a></div>
    <div className="summary-strip"><div><span className="item-icon expense-icon"><Icon name="card" /></span><div><small>Total em aberto</small><strong>{money(pending.reduce((sum, item) => sum + item.amount, 0))}</strong></div></div><div><span className="item-icon neutral-icon"><Icon name="card" /></span><div><small>Faturas pendentes</small><strong>{pending.length.toString().padStart(2, '0')}</strong></div></div><div><span className="item-icon income-icon"><Icon name="check" /></span><div><small>Faturas pagas</small><strong className="positive">{invoices.filter(item => item.paid).length.toString().padStart(2, '0')}</strong></div></div></div>
    <section className="panel form-panel" id="invoice-form"><div className="panel-heading"><div><h2>Adicionar uma fatura</h2><p>Deixe seus compromissos à vista.</p></div></div><form className="entry-form invoice-form" onSubmit={addInvoice}><label>Nome do cartão<input required maxLength={100} placeholder="Ex.: cartão principal" value={form.card} onChange={event => setForm({ ...form, card: event.target.value })} /></label><label>Vencimento<input required type="date" value={form.due} onChange={event => setForm({ ...form, due: event.target.value })} /></label><label>Valor da fatura (R$)<input required inputMode="decimal" placeholder="0,00" value={form.amount} onChange={event => setForm({ ...form, amount: event.target.value })} /></label><button className="button primary" type="submit"><Icon name="plus" size={18} />Adicionar fatura</button></form>{error && <p className="form-error" role="alert">{error}</p>}</section>
    <div className="section-toolbar"><div className="section-title"><h2>Minhas faturas</h2><span className="count-badge">{shown.length}</span></div><div className="filter-tabs" role="group" aria-label="Filtrar faturas">{[['all', 'Todas'], ['pending', 'Em aberto'], ['paid', 'Pagas']].map(([value, label]) => <button type="button" key={value} aria-pressed={filter === value} className={filter === value ? 'selected' : ''} onClick={() => setFilter(value)}>{label}</button>)}</div></div>
    <div className="invoice-grid">{shown.map((invoice, index) => { const overdue = !invoice.paid && invoice.due < today(); return <article className={`panel invoice-card ${invoice.paid ? 'is-paid' : ''}`} key={invoice.id}><div className="invoice-card-header"><span className={`credit-card-mini card-tone-${index % 2}`}><Icon name="card" size={24} /></span><span className={`status-badge ${invoice.paid ? 'paid' : overdue ? 'overdue' : 'pending'}`}>{invoice.paid ? 'Paga' : overdue ? 'Vencida' : 'Em aberto'}</span></div><h2>{invoice.card}</h2><p className="subtle">Vencimento em {dateLabel(invoice.due)} de {invoice.due.slice(0, 4)}</p><span className="invoice-value-label">Valor da fatura</span><strong className="invoice-value">{money(invoice.amount)}</strong><button type="button" className={`button ${invoice.paid ? 'secondary' : 'primary'} full-width`} onClick={() => setInvoices(items => items.map(item => item.id === invoice.id ? { ...item, paid: !item.paid } : item))}><Icon name={invoice.paid ? 'arrows' : 'check'} size={18} />{invoice.paid ? 'Reabrir fatura' : 'Marcar como paga'}</button></article>; })}</div>
    {!shown.length && <div className="panel empty-state"><Icon name="check" size={32} /><h2>Nenhuma fatura por aqui.</h2><p>Adicione uma fatura ou escolha outro filtro.</p></div>}
  </>;
}
