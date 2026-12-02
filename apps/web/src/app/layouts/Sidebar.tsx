import { NavLink } from 'react-router-dom';
import Icon from '../../shared/ui/Icon';
import type { IconName } from '../../shared/ui/Icon';

const links: { to: string; label: string; icon: IconName }[] = [
  { to: '/', label: 'Visão geral', icon: 'grid' },
  { to: '/wallets', label: 'Carteiras', icon: 'wallet' },
  { to: '/transactions', label: 'Lançamentos', icon: 'arrows' },
  { to: '/invoices', label: 'Faturas', icon: 'card' },
  { to: '/receipts', label: 'Cupons fiscais', icon: 'search' },
  { to: '/statements', label: 'Conciliação', icon: 'arrows' },
];
export default function Sidebar() {
  return (
      <aside className="sidebar">
        <NavLink to="/" className="brand" aria-label="ControlPerson, início"><span className="brand-mark"><Icon name="arrows" size={23} /></span><span>control<span className="brand-light">person</span><span className="brand-dot">.</span></span></NavLink>
        <div className="workspace"><span className="workspace-avatar">P</span><div><strong>Meu espaço pessoal</strong><small>Suas finanças, no lugar certo</small></div></div>
        <p className="nav-caption">PRINCIPAL</p>
        <nav aria-label="Navegação principal">{links.map(link => <NavLink key={link.to} to={link.to} end={link.to === '/'} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}><Icon name={link.icon} /><span>{link.label}</span><Icon name="chevron" size={15} className="nav-chevron" /></NavLink>)}</nav>
        <div className="sidebar-note"><span className="note-icon"><Icon name="leaf" /></span><strong>Um passo de cada vez.</strong><p>Organizar hoje é ter mais liberdade para o amanhã.</p><span className="note-rule" /></div>
        <div className="sidebar-footer"><span className="profile-avatar">EU</span><div><strong>Minha organização</strong><small>Conta pessoal</small></div><span className="online-dot" /></div>
      </aside>
  );
}
