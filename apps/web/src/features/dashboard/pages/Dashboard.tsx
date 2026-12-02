import { useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../../shared/ui/Icon';
import type { Wallet } from '../../wallets/types';
import type { Transaction } from '../../transactions/types';
import type { Invoice } from '../../invoices/types';
import { money, dateLabel, today } from '../../../shared/lib/format';

export default function Dashboard({ wallets, transactions, invoices }: { wallets: Wallet[]; transactions: Transaction[]; invoices: Invoice[] }) {
  const [month, setMonth] = useState(today().slice(0, 7));
  const filtered = transactions.filter(item => item.date.startsWith(month));
  const income = filtered.filter(item => item.amount > 0).reduce((sum, item) => sum + item.amount, 0);
  const expenses = -filtered.filter(item => item.amount < 0).reduce((sum, item) => sum + item.amount, 0);
  const balance = wallets.reduce((sum, item) => sum + item.balance, 0);
  const categories = Object.entries(filtered.filter(item => item.amount < 0).reduce<Record<string, number>>((all, item) => ({ ...all, [item.category]: (all[item.category] || 0) - item.amount }), {})).sort((a, b) => b[1] - a[1]);
  const sorted = [...filtered].sort((a, b) => a.date.localeCompare(b.date));
  let accumulated = 0;
  const values = [0, ...sorted.map(item => { accumulated += item.amount; return accumulated; })];
  const min = Math.min(...values, 0);
  const max = Math.max(...values, 1);
  const points = values.map((value, index) => [index / Math.max(values.length - 1, 1) * 660 + 12, 170 - (value - min) / (max - min) * 140]);
  const line = points.map(([x, y], i) => `${i ? 'L' : 'M'}${x},${y}`).join(' ');
  const recent = [...filtered].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4);
  const pending = invoices.filter(item => !item.paid);
  return <>
    <div className="page-heading"><div><p className="eyebrow">UM OLHAR PARA O QUE IMPORTA</p><h1>Sua vida financeira, <span>mais leve.</span></h1><p className="page-description">Acompanhe seu dinheiro e encontre espaço para os seus planos.</p></div><Link to="/transactions" className="button primary"><Icon name="plus" size={18} />Novo lançamento</Link></div>
    <div className="section-toolbar"><div className="section-title"><span className="status-dot" /><h2>Visão geral</h2><span className="subtle">Tudo no seu controle</span></div><label className="period-control">Período<input aria-label="Mês do resumo" type="month" value={month} onChange={event => setMonth(event.target.value || today().slice(0, 7))} /></label></div>
    <div className="stats-grid">
      <article className="stat-card balance-card"><div className="stat-top"><span>Saldo nas carteiras</span><span className="stat-icon"><Icon name="wallet" /></span></div><strong className="stat-value">{money(balance)}</strong><div className="stat-bottom"><span className="balance-pill">{wallets.length} carteiras</span><span>Seu saldo atual</span></div><span className="balance-decoration" /></article>
      <article className="stat-card"><div className="stat-top"><span>Entradas do mês</span><span className="stat-icon income-icon"><Icon name="arrow-down" /></span></div><strong className="stat-value">{money(income)}</strong><div className="stat-bottom"><span className="positive"><Icon name="arrow-up" size={14} />Entradas</span><span>{filtered.filter(item => item.amount > 0).length} recebimentos no período</span></div></article>
      <article className="stat-card"><div className="stat-top"><span>Saídas do mês</span><span className="stat-icon expense-icon"><Icon name="arrow-up" /></span></div><strong className="stat-value">{money(expenses)}</strong><div className="stat-bottom"><span className="expense-text"><Icon name="arrow-down" size={14} />Saídas</span><span>{filtered.filter(item => item.amount < 0).length} despesas no período</span></div></article>
    </div>
    <div className="dashboard-middle">
      <section className="panel flow-panel"><div className="panel-heading"><div><h2>Seu dinheiro em movimento</h2><p>Resultado acumulado dos lançamentos do período</p></div><span className="legend"><span />Resultado</span></div>
        <div className="chart-summary"><strong className={income - expenses < 0 ? 'negative' : ''}>{money(income - expenses)}</strong><span>resultado do mês</span></div>
        {filtered.length ? <div className="chart-layout"><div className="chart-scale"><span>{money(max)}</span><span>{money((max + min) / 2)}</span><span>{money(min)}</span></div><div className="chart-main"><svg viewBox="0 0 690 190" role="img" aria-label={`Resultado acumulado: ${money(income - expenses)}. ${sorted.map(item => `${dateLabel(item.date)}: ${item.description}, ${money(item.amount)}`).join('; ')}`} preserveAspectRatio="none"><defs><linearGradient id="chart-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="var(--chart-line)" stopOpacity=".18" /><stop offset="100%" stopColor="var(--chart-line)" stopOpacity="0" /></linearGradient></defs>{[30, 100, 170].map(y => <line key={y} x1="0" x2="690" y1={y} y2={y} stroke="var(--chart-grid)" strokeDasharray="4 5" />)}<path d={`${line} L${points[points.length - 1][0]},185 L12,185 Z`} fill="url(#chart-fill)" /><path d={line} fill="none" stroke="var(--chart-line)" strokeWidth="3" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />{points.slice(1).map(([x, y], i) => <circle key={i} cx={x} cy={y} r="4" fill="var(--surface)" stroke="var(--chart-line)" strokeWidth="2" />)}</svg><div className="chart-dates"><span>Início</span><span>{dateLabel(sorted[Math.floor((sorted.length - 1) / 2)].date)}</span><span>{dateLabel(sorted[sorted.length - 1].date)}</span></div></div></div> : <div className="empty-state compact"><Icon name="arrows" size={26} /><p>Nenhum lançamento neste período.</p></div>}
        <div className="chart-footer"><span className="mini-icon"><Icon name="leaf" size={16} /></span><p>{income >= expenses ? 'Um bom começo: suas entradas superam ou equilibram as saídas.' : 'Suas saídas superam as entradas. Que tal revisar os gastos?'}</p></div>
      </section>
      <section className="panel categories-panel"><div className="panel-heading"><div><h2>Para onde vai seu dinheiro</h2><p>Despesas por categoria</p></div></div><div className="category-total"><strong>{money(expenses)}</strong><span>em despesas neste mês</span></div><div className="category-list">{categories.length ? categories.map(([name, value], index) => <div className="category-row" key={name}><div className="category-label"><span><i className={`category-dot color-${index % 4}`} />{name}</span><strong>{money(value)}</strong></div><div className="progress-track"><span className={`color-${index % 4}`} style={{ width: `${value / expenses * 100}%` }} /></div></div>) : <p className="subtle">Nenhuma despesa neste período.</p>}</div><Link to="/transactions" className="text-link">Explorar lançamentos <Icon name="chevron" size={15} /></Link></section>
    </div>
    <div className="dashboard-bottom"><section className="panel"><div className="panel-heading"><div><h2>Últimos lançamentos</h2><p>Os pequenos movimentos também contam.</p></div><Link to="/transactions" className="text-link">Ver todos <Icon name="chevron" size={15} /></Link></div><div className="transaction-list">{recent.map(item => <div className="transaction-row" key={item.id}><span className={`item-icon ${item.amount > 0 ? 'income-icon' : 'neutral-icon'}`}><Icon name={item.amount > 0 ? 'arrow-down' : 'arrow-up'} size={18} /></span><div className="item-description"><strong>{item.description}</strong><small>{item.category} <span>·</span> {dateLabel(item.date)}</small></div><strong className={`amount ${item.amount > 0 ? 'positive' : ''}`}>{item.amount > 0 ? '+' : '−'} {money(Math.abs(item.amount))}</strong></div>)}{!recent.length && <p className="empty-state">Seus lançamentos aparecerão aqui.</p>}</div></section>
    <section className="panel"><div className="panel-heading"><div><h2>No seu radar</h2><p>Um olhar atento às próximas faturas.</p></div><span className="count-badge">{pending.length}</span></div>{pending.slice(0, 3).map((invoice, index) => <div className="upcoming-row" key={invoice.id}><span className={`credit-card-mini card-tone-${index % 2}`}><Icon name="card" size={19} /></span><div className="item-description"><strong>{invoice.card}</strong><small>Vencimento em {dateLabel(invoice.due)}</small></div><strong className="amount">{money(invoice.amount)}</strong></div>)}{!pending.length && <p className="empty-state">Tudo em dia. Nenhuma fatura pendente.</p>}<Link to="/invoices" className="button secondary full-width">Gerenciar faturas <Icon name="chevron" size={16} /></Link></section></div>
  </>;
}
