import { useEffect, useState } from 'react';
import { isAxiosError } from 'axios';
import Icon from '../../../shared/ui/Icon';
import { api } from '../../../shared/api/client';
import { money } from '../../../shared/lib/format';
import { categoryNames } from '../types';
import type { Category, Preview, Receipt } from '../types';

function errorMessage(error: unknown) {
  if (isAxiosError(error)) {
    if (error.response?.status === 401) return 'Sua sessão expirou. Entre novamente para continuar.';
    const detail = error.response?.data?.detail;
    return typeof detail === 'string' ? detail : 'Não foi possível concluir. Confira os dados e tente novamente.';
  }
  return error instanceof Error ? error.message : 'Não foi possível ler este arquivo.';
}
export default function Receipts() {
  const [logged, setLogged] = useState(() => Boolean(localStorage.getItem('pc_token')));
  const [signup, setSignup] = useState(false);
  const [auth, setAuth] = useState({ nome: '', email: '', senha: '' });
  const [url, setUrl] = useState('');
  const [preview, setPreview] = useState<Preview | null>(null);
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    if (!logged) return;
    const controller = new AbortController();
    api.get<Receipt[]>('/cupons', { signal: controller.signal }).then(response => setReceipts(response.data)).catch(error => {
      if (controller.signal.aborted) return;
      if (isAxiosError(error) && error.response?.status === 401) { localStorage.removeItem('pc_token'); setLogged(false); }
      setError(errorMessage(error));
    });
    return () => controller.abort();
  }, [logged, reload]);
  async function run(action: () => Promise<void>) {
    setError(''); setNotice(''); setBusy('Aguarde...');
    try { await action(); } catch (error) {
      setError(errorMessage(error));
      if (isAxiosError(error) && error.response?.status === 401) { localStorage.removeItem('pc_token'); setLogged(false); setPreview(null); setReceipts([]); }
    } finally { setBusy(''); }
  }
  async function authenticate(event: React.FormEvent) {
    event.preventDefault();
    await run(async () => {
      if (signup) await api.post('/auth/signup', auth);
      const response = await api.post('/auth/login', { email: auth.email, senha: auth.senha });
      localStorage.setItem('pc_token', response.data.access_token);
      setAuth({ nome: '', email: '', senha: '' }); setLogged(true);
    });
  }
  async function consult(input: { url: string } | { xml: string }) {
    setPreview(null); setBusy('Consultando e classificando os itens...');
    const response = await api.post<Preview>('/cupons/prever', input, { timeout: 25000 });
    setPreview(response.data);
  }
  async function fileSelected(file?: File) {
    if (!file) return;
    setPreview(null);
    await run(async () => {
      if (file.name.toLowerCase().endsWith('.xml')) {
        if (file.size > 512000) throw new Error('O XML deve ter até 500 KB.');
        await consult({ xml: await file.text() });
      } else {
        const { readQr } = await import('../lib/readQr');
        const link = await readQr(file, setBusy);
        setUrl(link); await consult({ url: link });
      }
    });
  }
  async function save() {
    if (!preview) return;
    await run(async () => {
      await api.post('/cupons', { token: preview.token, categorias: preview.cupom.itens.map(item => ({ numero: item.numero, categoria: item.categoria })) });
      setPreview(null); setReload(value => value + 1); setNotice('Cupom salvo com as categorias revisadas.');
    });
  }
  const totals = receipts.reduce<Record<string, number>>((summary, receipt) => {
    receipt.itens.forEach(item => { summary[item.categoria] = (summary[item.categoria] || 0) + Math.round(Number(item.valor) * 100); });
    return summary;
  }, {});
  return <>
    <div className="page-heading"><div><p className="eyebrow">DO CUPOM À CLAREZA</p><h1>Suas compras, <span>classificadas.</span></h1><p className="page-description">Envie uma foto ou PDF da NFC-e do Paraná e descubra para onde vai seu dinheiro.</p></div><span className="heading-counter">NFC-e · Paraná</span></div>
    <div className="receipt-steps"><span><b>1</b> Envie o cupom</span><span><b>2</b> Revise as categorias</span><span><b>3</b> Salve seus gastos</span></div>
    {error && <p className="receipt-alert error" role="alert">{error}</p>}{notice && <p className="receipt-alert success" role="status">{notice}</p>}
    {!logged ? <section className="panel receipt-login"><div className="panel-heading"><div><h2>{signup ? 'Crie sua conta' : 'Entre para organizar seus cupons'}</h2><p>Seus cupons e categorias ficam associados à sua conta.</p></div></div><form className="entry-form" onSubmit={authenticate}>{signup && <label>Seu nome<input required maxLength={100} autoComplete="name" value={auth.nome} onChange={event => setAuth({ ...auth, nome: event.target.value })} /></label>}<label>E-mail<input required type="email" autoComplete="email" value={auth.email} onChange={event => setAuth({ ...auth, email: event.target.value })} /></label><label>Senha<input required minLength={signup ? 8 : 1} type="password" autoComplete={signup ? 'new-password' : 'current-password'} value={auth.senha} onChange={event => setAuth({ ...auth, senha: event.target.value })} /></label><button className="button primary" disabled={Boolean(busy)}>{signup ? 'Criar conta e entrar' : 'Entrar'}</button></form><button className="text-link auth-toggle" disabled={Boolean(busy)} onClick={() => { setSignup(!signup); setError(''); }}>{signup ? 'Já tenho uma conta' : 'Ainda não tenho conta'}</button></section> : <>
      <section className="panel"><div className="panel-heading"><div><h2>Importar um cupom fiscal</h2><p>O QR Code da foto ou PDF precisa estar legível. A consulta traz os produtos do portal da SEFAZ-PR.</p></div><button className="text-link" disabled={Boolean(busy)} onClick={() => { localStorage.removeItem('pc_token'); setLogged(false); setPreview(null); setReceipts([]); }}>Sair</button></div>
        <div className="receipt-upload"><Icon name="card" size={32} /><h2>Uma foto, um PDF, uma compra organizada.</h2><p>JPG, PNG, WebP ou PDF até 12 MB · primeiras 5 páginas do PDF</p><div className="receipt-upload-actions"><label className={`button primary ${busy ? 'disabled' : ''}`}>Escolher arquivo<input className="file-input" type="file" aria-label="Selecionar foto, PDF ou XML do cupom" accept="image/jpeg,image/png,image/webp,application/pdf,.xml" disabled={Boolean(busy)} onChange={event => { const file = event.target.files?.[0]; event.target.value = ''; void fileSelected(file); }} /></label><label className={`button secondary ${busy ? 'disabled' : ''}`}>Tirar foto<input className="file-input" type="file" aria-label="Fotografar cupom" accept="image/jpeg,image/png,image/webp" capture="environment" disabled={Boolean(busy)} onChange={event => { const file = event.target.files?.[0]; event.target.value = ''; void fileSelected(file); }} /></label></div><small>A imagem é lida no seu dispositivo. O link do QR Code é enviado para consulta. Você também pode escolher um XML.</small></div>
        <form className="entry-form receipt-link-form" onSubmit={event => { event.preventDefault(); void run(() => consult({ url })); }}><label>Ou cole o link do QR Code<input required type="url" placeholder="https://www.fazenda.pr.gov.br/nfce/qrcode?p=..." value={url} onChange={event => setUrl(event.target.value)} /></label><button className="button secondary" disabled={Boolean(busy)}>Consultar NFC-e</button></form>
      </section>
      {preview && <section className="panel receipt-preview"><div className="panel-heading"><div><h2>{preview.cupom.emitente}</h2><p>{preview.cupom.cnpj} · {new Date(preview.cupom.data_emissao).toLocaleString('pt-BR')}</p></div><strong>{money(Number(preview.cupom.valor_total))}</strong></div>{preview.cupom.avisos?.map(message => <p className="receipt-hint" key={message}>{message}</p>)}<div className="table-scroll"><table><thead><tr><th>Produto</th><th>Quantidade</th><th>Valor</th><th>Categoria sugerida</th></tr></thead><tbody>{preview.cupom.itens.map(item => <tr key={item.numero}><td><strong>{item.descricao}</strong><small className="receipt-confidence">{item.confianca === 'baixa' ? 'Revise este item' : `Confiança ${item.confianca}`}{!item.contabiliza ? ' · não compõe o total' : ''}</small></td><td>{item.quantidade} {item.unidade}</td><td className="amount">{money(Number(item.valor))}</td><td><select className="receipt-category" aria-label={`Categoria de ${item.descricao}`} value={item.categoria} onChange={event => setPreview(current => current ? { ...current, cupom: { ...current.cupom, itens: current.cupom.itens.map(product => product.numero === item.numero ? { ...product, categoria: event.target.value as Category } : product) } } : null)}>{Object.entries(categoryNames).map(([id, name]) => <option value={id} key={id}>{name}</option>)}</select></td></tr>)}</tbody></table></div><div className="receipt-save-row"><span>Ajuste do cupom: {money(Number(preview.cupom.ajuste))}</span><button className="button primary" disabled={Boolean(busy)} onClick={() => void save()}><Icon name="check" size={18} />Salvar cupom revisado</button></div></section>}
      <div className="section-toolbar"><div className="section-title"><h2>Gastos por categoria</h2></div><span className="subtle">Últimos {receipts.length} cupons · limite de 50</span></div><div className="receipt-totals">{Object.entries(categoryNames).map(([id, name]) => <article className="panel" key={id}><span>{name}</span><strong>{money((totals[id] || 0) / 100)}</strong></article>)}</div><p className="receipt-hint">Ajustes não distribuídos: {money(receipts.reduce((sum, receipt) => sum + Math.round(Number(receipt.ajuste) * 100), 0) / 100)}. Os cupons ficam neste histórico; não criam lançamentos em duplicidade.</p>
      <section className="panel receipt-history"><div className="panel-heading"><div><h2>Cupons importados</h2><p>Seus itens e categorias revisadas, em um só lugar.</p></div></div>{!receipts.length && <p className="empty-state">Nenhum cupom salvo ainda. Importe sua primeira compra acima.</p>}{receipts.map(receipt => <details className="receipt-details" key={receipt.id_cupom}><summary><span><strong>{receipt.emitente}</strong><small>{new Date(receipt.data_emissao).toLocaleDateString('pt-BR')} · {receipt.itens.length} itens</small></span><strong>{money(Number(receipt.valor_total))}</strong></summary><p className="receipt-key">Chave: {receipt.chave}</p>{receipt.itens.map(item => <div className="receipt-history-item" key={item.numero}><span>{item.descricao}<small>{categoryNames[item.categoria]}</small></span><strong>{money(Number(item.valor))}</strong></div>)}</details>)}</section>
    </>}
    {busy && <p className="receipt-progress" role="status" aria-live="polite">{busy}</p>}
  </>;
}
