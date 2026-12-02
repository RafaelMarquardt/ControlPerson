import type { ReactNode } from 'react';
import Sidebar from './Sidebar';
import { useLocation } from 'react-router-dom';
import ThemeToggle from '../../shared/ui/ThemeToggle';

export default function AppLayout({ children }: { children: ReactNode }) {
  const pathname = useLocation().pathname;
  const isReceipts = pathname === '/receipts';
  const isStatements = pathname === '/statements';
  return <>
    <a className="skip-link" href="#main">Pular para o conteúdo</a>
    <div className="app-shell">
      <Sidebar />
      <div className="main-shell">
        <header className="topbar"><span>Seu dinheiro. <strong>Suas escolhas.</strong></span><div className="topbar-right"><span className="demo-badge"><span />{isStatements ? 'Conciliação de cartões' : isReceipts ? 'Seus cupons · Paraná' : 'Dados de demonstração'}</span><ThemeToggle /><span className="topbar-divider" /><span className="profile-avatar small">EU</span></div></header>
        <main id="main" className="main-content">
          {children}
          <footer className="page-footer"><span>ControlPerson <span className="footer-dot">·</span> Mais clareza para a sua vida financeira.</span><span>{isStatements ? 'Importações associadas à sua conta' : isReceipts ? 'Cupons associados à sua conta' : 'Dados de exemplo · alterações válidas nesta sessão'}</span></footer>
        </main>
      </div>
    </div>
  </>;
}
