import { useEffect, useState } from 'react';
import { isAxiosError } from 'axios';
import Icon from '../../../shared/ui/Icon';
import AccountLogin from '../../../shared/ui/AccountLogin';
import { api } from '../../../shared/api/client';
import { money, dateLabel } from '../../../shared/lib/format';
import { categoryNames } from '../../receipts/types';
import type { Category } from '../../receipts/types';
import type { Analysis, StatementRow, StatementPreview, Statement, Candidate, ImportedRow } from '../types';

const banks = { nubank: 'Nubank', mercado_pago: 'Mercado Pago', banco_do_brasil: 'Banco do Brasil', inter: 'Banco Inter' };
const kinds = { compra: 'Compra', encargo: 'Encargo / tarifa', estorno: 'Estorno / crédito', pagamento: 'Pagamento de fatura' };
type Card = { id_portador: number; nome: string; tipo: string };
type Wallet = { id_carteira: number; nome: string };
function amount(value: string) {
  const text = value.trim().replace(/R\$\s*/g, '');
  const normalized = text.includes(',') ? text.replaceAll('.', '').replace(',', '.') : text;
  if (!/^-?\d{1,10}(\.\d{1,2})?$/.test(normalized)) throw new Error('Informe valores com até duas casas decimais.');
  const [integer, fraction = ''] = normalized.split('.');
  return `${integer}.${fraction.padEnd(2, '0')}`;
}
function message(error: unknown) {
  if (isAxiosError(error)) return typeof error.response?.data?.detail === 'string' ? error.response.data.detail : 'Não foi possível concluir. Confira os campos e sua conexão.';
  return error instanceof Error ? error.message : 'Falha ao processar a fatura.';
}
export default function Statements() {
  const [logged, setLogged] = useState(() => Boolean(localStorage.getItem('pc_token')));
  const [cards, setCards] = useState<Card[]>([]);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [analiticas, setAnaliticas] = useState<{ id_analitica: number; nome: string }[]>([]);
  const [batches, setBatches] = useState<Statement[]>([]);
  const [cardId, setCardId] = useState('');
  const [bank, setBank] = useState('nubank');
  const [reference, setReference] = useState('');
  const [total, setTotal] = useState('');
  const [filename, setFilename] = useState('');
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [rows, setRows] = useState<StatementRow[]>([]);
  const [preview, setPreview] = useState<StatementPreview | null>(null);
  const [duplicates, setDuplicates] = useState(false);
  const [difference, setDifference] = useState(false);
  const [batchId, setBatchId] = useState('');
  const [batch, setBatch] = useState<Statement | null>(null);
  const [active, setActive] = useState<number | null>(null);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [analiticaId, setAnaliticaId] = useState('');
  const [confirmNew, setConfirmNew] = useState(false);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [reload, setReload] = useState(0);
  const [newCard, setNewCard] = useState({ nome: '', walletId: '', walletName: 'Pessoal' });

  function handleError(error: unknown) {
    setError(message(error));
    if (isAxiosError(error) && error.response?.status === 401) { localStorage.removeItem('pc_token'); setLogged(false); setBatch(null); setBatches([]); setPreview(null); setRows([]); setAnalysis(null); }
  }
  async function run(action: () => Promise<void>) {
    setError(''); setNotice(''); setBusy('Processando...');
    try { await action(); } catch (error) { handleError(error); } finally { setBusy(''); }
  }
  useEffect(() => {
    if (!logged) return;
    const controller = new AbortController();
    Promise.all([api.get<Card[]>('/portadores', { signal: controller.signal }), api.get<Statement[]>('/extratos', { signal: controller.signal }), api.get('/extratos/analiticas', { signal: controller.signal }), api.get<Wallet[]>('/carteiras', { signal: controller.signal })]).then(([cards, batches, analiticas, wallets]) => {
      setCards(cards.data.filter(card => card.tipo === 'cartao_credito')); setBatches(batches.data); setAnaliticas(analiticas.data); setWallets(wallets.data);
    }).catch(error => { if (!controller.signal.aborted) handleError(error); });
    return () => controller.abort();
  }, [logged, reload]);
  useEffect(() => {
    if (!logged || !batchId) return;
    const controller = new AbortController();
    api.get<Statement>(`/extratos/${batchId}`, { signal: controller.signal }).then(response => setBatch(response.data)).catch(error => { if (!controller.signal.aborted) handleError(error); });
    return () => controller.abort();
  }, [logged, batchId, reload]);
  function edit(index: number, patch: Partial<StatementRow>) { setRows(items => items.map((item, i) => i === index ? { ...item, ...patch } : item)); setPreview(null); }
  async function readFile(file?: File) {
    if (!file) return;
    setPreview(null); setRows([]); setAnalysis(null);
    await run(async () => {
      if (!cardId || !reference) throw new Error('Escolha o cartão e o mês da fatura antes de ler o PDF.');
      const { readStatementPdf } = await import('../lib/readPdf');
      const texto = await readStatementPdf(file, setBusy);
      setBusy('Identificando e classificando os movimentos...');
      const { data } = await api.post<Analysis>('/extratos/analisar', { texto, banco: bank, referencia: reference });
      setAnalysis(data); setRows(data.itens.map(item => ({ ...item, selected: true }))); setFilename(file.name);
    });
  }
  async function review() {
    await run(async () => {
      if (!cardId || !reference) throw new Error('Selecione o cartão e o mês da fatura.');
      const selected = rows.filter(item => item.selected).map(item => ({ ...item, valor: amount(item.valor) }));
      if (!selected.length) throw new Error('Selecione pelo menos um movimento.');
      const { data } = await api.post<StatementPreview>('/extratos/prever', { id_portador: Number(cardId), banco: bank, referencia: reference, nome_arquivo: filename || 'Inclusão manual', total_fatura: amount(total), itens: selected });
      setPreview(data); setDuplicates(false); setDifference(false);
    });
  }
  async function save() {
    if (!preview) return;
    await run(async () => {
      const { data } = await api.post<Statement>('/extratos', { token: preview.token, confirmar_duplicidades: duplicates, confirmar_diferenca: difference });
      setBatch(data); setBatchId(String(data.id_importacao)); setPreview(null); setRows([]); setAnalysis(null); setReload(value => value + 1); setNotice('Movimentos importados. Agora revise as correspondências para conciliar.');
    });
  }
  async function inspect(item: ImportedRow) {
    await run(async () => {
      setActive(item.id_item); setCandidates([]); setAnaliticaId(''); setConfirmNew(false);
      const { data } = await api.get<Candidate[]>(`/extratos/itens/${item.id_item}/sugestoes`); setCandidates(data);
    });
  }
  const activeItem = batch?.itens?.find(item => item.id_item === active);
  async function act(item: ImportedRow, acao: 'ignorar' | 'vincular' | 'criar', id?: number) {
    await run(async () => {
      if (acao === 'criar' && !id) throw new Error('Selecione a categoria do lançamento.');
      await api.post(`/extratos/itens/${item.id_item}/conciliar`, { acao, versao: item.versao, ...(acao === 'vincular' ? { id_lancamento: id } : acao === 'criar' ? { id_analitica: id, confirmar_novo: confirmNew } : {}) });
      setActive(null); setCandidates([]); setReload(value => value + 1); setNotice(acao === 'ignorar' ? 'Movimento ignorado sem alterar seus lançamentos.' : 'Movimento conciliado.');
    });
  }
  async function createCard(event: React.FormEvent) {
    event.preventDefault();
    await run(async () => {
      let walletId = newCard.walletId || String(wallets[0]?.id_carteira || '');
      if (!walletId) { const { data } = await api.post<Wallet>('/carteiras', { nome: newCard.walletName }); walletId = String(data.id_carteira); setWallets(items => [...items, data]); setNewCard(current => ({ ...current, walletId })); }
      const { data } = await api.post<Card>('/portadores', { id_carteira: Number(walletId), nome: newCard.nome, tipo: 'cartao_credito', saldo_inicial: '0' });
      setCards(items => [...items, data]); setCardId(String(data.id_portador)); setNewCard(current => ({ ...current, nome: '' })); setNotice('Cartão cadastrado.');
    });
  }
  return <>
    <div className="page-heading"><div><p className="eyebrow">CADA COMPRA NO SEU LUGAR</p><h1>Importar e <span>conciliar.</span></h1><p className="page-description">Leia a fatura, classifique os movimentos e confira os lançamentos da sua conta.</p></div><span className="heading-counter">Nubank · Mercado Pago · BB · Inter</span></div>
    <div className="receipt-steps"><span><b>1</b> Ler o PDF</span><span><b>2</b> Revisar e importar</span><span><b>3</b> Conciliar</span></div>
    {error && <p className="receipt-alert error" role="alert">{error}</p>}{notice && <p className="receipt-alert success" role="status">{notice}</p>}
    {!logged ? <AccountLogin onAuthenticated={() => setLogged(true)} /> : <>
      <section className="panel statement-source"><div className="panel-heading"><div><h2>Relatório do cartão</h2><p>Use o PDF original do banco, com texto selecionável. A leitura precisa ser revisada.</p></div><button className="text-link" disabled={Boolean(busy)} onClick={() => { localStorage.removeItem('pc_token'); setLogged(false); setBatch(null); setBatches([]); setRows([]); setPreview(null); setAnalysis(null); }}>Sair</button></div><div className="entry-form statement-source-form"><label>Cartão<select value={cardId} onChange={event => { setCardId(event.target.value); setPreview(null); }}><option value="">Selecione o cartão</option>{cards.map(card => <option key={card.id_portador} value={card.id_portador}>{card.nome}</option>)}</select></label><label>Banco<select value={bank} onChange={event => { setBank(event.target.value); setRows([]); setAnalysis(null); setPreview(null); }}>{Object.entries(banks).map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label><label>Mês da fatura<input type="month" required value={reference} onChange={event => { setReference(event.target.value); setRows([]); setAnalysis(null); setPreview(null); }} /></label><label>Total da fatura (R$)<input inputMode="decimal" placeholder="0,00" value={total} onChange={event => { setTotal(event.target.value); setPreview(null); }} /></label></div><div className="receipt-upload statement-upload"><Icon name="card" size={28} /><h2>Uma fatura, todos os movimentos à vista.</h2><p>PDF com texto · até 15 MB e 40 páginas · sem OCR para digitalizações</p><label className={`button primary ${busy || !cardId || !reference ? "disabled" : ""}`}>Escolher PDF<input className="file-input" type="file" accept="application/pdf" aria-label="Selecionar PDF da fatura" disabled={Boolean(busy) || !cardId || !reference} onChange={event => { const file = event.target.files?.[0]; event.target.value = ''; void readFile(file); }} /></label><small>O PDF é lido no navegador. O texto extraído é enviado para identificar os movimentos; o arquivo não é armazenado.</small></div><details className="statement-register"><summary>Cadastrar um cartão</summary><form className="entry-form statement-register-form" onSubmit={createCard}><label>Nome do cartão<input required maxLength={100} placeholder="Ex.: Nubank final 1234" value={newCard.nome} onChange={event => setNewCard({ ...newCard, nome: event.target.value })} /></label>{wallets.length ? <label>Carteira<select value={newCard.walletId || wallets[0]?.id_carteira} onChange={event => setNewCard({ ...newCard, walletId: event.target.value })}>{wallets.map(wallet => <option key={wallet.id_carteira} value={wallet.id_carteira}>{wallet.nome}</option>)}</select></label> : <label>Nome da carteira<input required value={newCard.walletName} onChange={event => setNewCard({ ...newCard, walletName: event.target.value })} /></label>}<button className="button secondary" disabled={Boolean(busy)}>Cadastrar cartão</button></form></details></section>
      {(analysis || rows.length > 0) && <section className="panel statement-review"><div className="panel-heading"><div><h2>Revise os movimentos extraídos</h2><p>{filename} · {rows.filter(item => item.selected).length} selecionados. Corrija valores, datas e categorias antes de importar.</p></div></div>{analysis?.avisos.map(value => <p key={value} className="receipt-hint">{value}</p>)}{Boolean(analysis?.total_nao_reconhecidas) && <details className="statement-register"><summary>{analysis?.total_nao_reconhecidas} linhas com data não foram reconhecidas</summary><p className="receipt-hint">Confira também o PDF original: linhas sem data podem não aparecer nesta lista.</p>{analysis?.nao_reconhecidas.map((line, index) => <pre className="statement-raw-line" key={index}>{line}</pre>)}</details>}<div className="table-scroll"><table className="statement-edit-table"><thead><tr><th>Incluir</th><th>Data</th><th>Descrição</th><th>Valor (R$)</th><th>Natureza</th><th>Categoria</th></tr></thead><tbody>{rows.map((item, index) => <tr key={item.numero}><td><input aria-label={`Incluir movimento ${item.numero}`} type="checkbox" checked={Boolean(item.selected)} onChange={event => edit(index, { selected: event.target.checked })} /></td><td><input aria-label={`Data ${item.numero}`} type="date" value={item.data_compra} onChange={event => edit(index, { data_compra: event.target.value })} /></td><td><input aria-label={`Descrição ${item.numero}`} value={item.descricao} maxLength={250} onChange={event => edit(index, { descricao: event.target.value })} /></td><td><input aria-label={`Valor ${item.numero}`} inputMode="decimal" value={item.valor} onChange={event => edit(index, { valor: event.target.value })} /></td><td><select aria-label={`Natureza ${item.numero}`} value={item.natureza} onChange={event => edit(index, { natureza: event.target.value as StatementRow['natureza'] })}>{Object.entries(kinds).map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></td><td><select aria-label={`Categoria ${item.numero}`} value={item.categoria} onChange={event => edit(index, { categoria: event.target.value as Category })}>{Object.entries(categoryNames).map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></td></tr>)}</tbody></table></div><div className="receipt-save-row"><button className="button secondary" disabled={Boolean(busy) || rows.length >= 500} onClick={() => { setRows(items => [...items, { numero: Math.max(0, ...items.map(item => item.numero)) + 1, data_compra: `${reference}-01`, descricao: '', valor: '', natureza: 'compra', categoria: 'outros', selected: true }]); setPreview(null); }}><Icon name="plus" size={16} />Adicionar linha</button><button className="button primary" disabled={Boolean(busy)} onClick={() => void review()}>Revisar importação</button></div></section>}
      {preview && <section className="panel statement-preview"><div className="panel-heading"><div><h2>Confirmar os movimentos revisados</h2><p>{preview.itens.length} movimentos · total informado: {money(Number(preview.total_fatura))}</p></div></div><p className="receipt-hint">Diferença entre o total informado e os movimentos de compra/estorno: <strong>{money(Number(preview.diferenca))}</strong>. Pagamentos de fatura não entram como nova despesa.</p>{Number(preview.diferenca) !== 0 && <label className="statement-check"><input type="checkbox" checked={difference} onChange={event => setDifference(event.target.checked)} />Revisei a diferença, incluindo saldo anterior e movimentos não extraídos.</label>}{preview.itens.some(item => item.possivel_duplicidade) && <><p className="receipt-alert error">{preview.itens.filter(item => item.possivel_duplicidade).length} movimentos podem estar repetidos. Volte à revisão e desmarque os que não devem ser importados.</p><ul className="statement-duplicate-list">{preview.itens.filter(item => item.possivel_duplicidade).map(item => <li key={item.numero}>Linha {item.numero}: {dateLabel(item.data_compra)} - {item.descricao} - {money(Number(item.valor))}</li>)}</ul><label className="statement-check"><input type="checkbox" checked={duplicates} onChange={event => setDuplicates(event.target.checked)} />Conferi as repetições e quero manter estes movimentos.</label></>}<button className="button primary" disabled={Boolean(busy) || (Number(preview.diferenca) !== 0 && !difference) || (preview.itens.some(item => item.possivel_duplicidade) && !duplicates)} onClick={() => void save()}>Confirmar importação</button></section>}
      <section className="panel statement-history"><div className="panel-heading"><div><h2>Conciliação de faturas</h2><p>Compare com os lançamentos da sua conta. As demais telas financeiras ainda usam dados demonstrativos.</p></div><button className="button secondary" disabled={Boolean(busy)} onClick={() => { setActive(null); setReload(value => value + 1); }}>Atualizar</button></div><label className="statement-batch-label">Importação<select value={batchId} onChange={event => { setBatchId(event.target.value); setBatch(null); setActive(null); }}>{!batches.length && <option value="">Nenhuma fatura importada</option>}{Boolean(batches.length) && <option value="">Escolha uma importação</option>}{batches.map(item => <option key={item.id_importacao} value={item.id_importacao}>{item.portador.nome} · {item.referencia} · {item.nome_arquivo}</option>)}</select></label>{batch && <><div className="summary-strip statement-summary">{[['pendente', 'Pendentes'], ['conciliado', 'Conciliados'], ['ignorado', 'Ignorados']].map(([state, label]) => <div key={state}><div><small>{label}</small><strong>{batch.itens?.filter(item => item.estado === state).length || 0}</strong></div></div>)}</div><div className="table-scroll"><table><thead><tr><th>Data</th><th>Descrição</th><th>Valor</th><th>Categoria</th><th>Situação</th><th>Ação</th></tr></thead><tbody>{batch.itens?.map(item => <tr key={item.id_item}><td className="nowrap">{dateLabel(item.data_compra.slice(0, 10))}</td><td><strong>{item.descricao}</strong><small className="receipt-confidence">{kinds[item.natureza]}{item.possivel_duplicidade ? ' · possível duplicidade' : ''}</small></td><td className="amount">{item.natureza === 'estorno' ? '− ' : ''}{money(Number(item.valor))}</td><td>{categoryNames[item.categoria]}</td><td><span className={`status-badge ${item.estado === 'conciliado' ? 'paid' : 'pending'}`}>{item.estado}</span>{item.id_lancamento && <small className="receipt-confidence">Lançamento #{item.id_lancamento}</small>}</td><td>{item.estado === 'pendente' && (item.natureza === 'pagamento' ? <button className="button secondary" disabled={Boolean(busy)} onClick={() => void act(item, 'ignorar')}>Ignorar pagamento</button> : <button className="button secondary" disabled={Boolean(busy)} onClick={() => void inspect(item)}>Analisar</button>)}</td></tr>)}</tbody></table></div></>}{!batches.length && <p className="empty-state">As faturas importadas aparecerão aqui para conciliação.</p>}</section>
      {activeItem && <section className="panel statement-candidates"><div className="panel-heading"><div><h2>Conferir: {activeItem.descricao}</h2><p>{money(Number(activeItem.valor))} · {dateLabel(activeItem.data_compra.slice(0, 10))} · mesmo cartão, valor e datas com até 3 dias de diferença</p></div></div>{candidates.length ? candidates.map(candidate => <div className="statement-candidate" key={candidate.id_lancamento}><div><strong>#{candidate.id_lancamento} · {candidate.descricao}</strong><small>{dateLabel(candidate.data_lancamento)} · {candidate.motivos.join(' · ')}</small></div><button className="button primary" disabled={Boolean(busy)} onClick={() => void act(activeItem, 'vincular', candidate.id_lancamento)}>Confirmar vínculo</button></div>) : <p className="receipt-hint">Nenhuma correspondência disponível pelos critérios acima.</p>}<details className="statement-register"><summary>Criar um lançamento para este movimento</summary><p className="receipt-hint">Use esta opção apenas se a compra ainda não estiver registrada. O lançamento será criado como não pago; a compra do cartão não quita a fatura.</p><div className="entry-form"><label>Categoria do lançamento<select value={analiticaId} onChange={event => setAnaliticaId(event.target.value)}><option value="">Selecione a categoria cadastrada</option>{analiticas.map(item => <option key={item.id_analitica} value={item.id_analitica}>{item.nome}</option>)}</select></label>{!analiticas.length && <p className="receipt-hint">Cadastre uma categoria financeira para habilitar novos registros. O vinculo com lancamentos existentes continua disponivel.</p>}<label className="statement-check"><input type="checkbox" checked={confirmNew} onChange={event => setConfirmNew(event.target.checked)} />Verifiquei as sugestões e confirmo um novo lançamento, mesmo se houver movimento semelhante.</label><button className="button secondary" disabled={Boolean(busy) || !analiticaId} onClick={() => void act(activeItem, 'criar', Number(analiticaId))}>Criar e conciliar</button></div></details><button className="text-link auth-toggle" disabled={Boolean(busy)} onClick={() => void act(activeItem, 'ignorar')}>Ignorar este movimento sem alterar lançamentos</button></section>}
    </>}{busy && <p className="receipt-progress" role="status">{busy}</p>}
  </>;
}
