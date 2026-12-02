import { useState } from 'react';
import { isAxiosError } from 'axios';
import { api } from '../api/client';

export default function AccountLogin({ onAuthenticated }: { onAuthenticated: () => void }) {
  const [form, setForm] = useState({ nome: '', email: '', senha: '' });
  const [signup, setSignup] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError('');
    try {
      if (signup) await api.post('/auth/signup', form);
      const { data } = await api.post('/auth/login', { email: form.email, senha: form.senha });
      localStorage.setItem('pc_token', data.access_token);
      setForm({ nome: '', email: '', senha: '' }); onAuthenticated();
    } catch (error) {
      const detail = isAxiosError(error) ? error.response?.data?.detail : null;
      setError(typeof detail === 'string' ? detail : 'Não foi possível entrar. Confira os dados e a conexão.');
    } finally { setBusy(false); }
  }
  return <section className="panel receipt-login"><div className="panel-heading"><div><h2>{signup ? 'Crie sua conta' : 'Entre para importar suas faturas'}</h2><p>Seus cartões e lançamentos ficam associados à sua conta.</p></div></div><form className="entry-form" onSubmit={submit}>{signup && <label>Nome<input required maxLength={100} autoComplete="name" value={form.nome} onChange={event => setForm({ ...form, nome: event.target.value })} /></label>}<label>E-mail<input required type="email" autoComplete="email" value={form.email} onChange={event => setForm({ ...form, email: event.target.value })} /></label><label>Senha<input required type="password" minLength={signup ? 8 : 1} autoComplete={signup ? 'new-password' : 'current-password'} value={form.senha} onChange={event => setForm({ ...form, senha: event.target.value })} /></label><button className="button primary" disabled={busy}>{busy ? 'Aguarde...' : signup ? 'Criar conta e entrar' : 'Entrar'}</button></form>{error && <p className="form-error" role="alert">{error}</p>}<button className="text-link auth-toggle" disabled={busy} onClick={() => setSignup(!signup)}>{signup ? 'Já tenho uma conta' : 'Criar uma conta'}</button></section>;
}
