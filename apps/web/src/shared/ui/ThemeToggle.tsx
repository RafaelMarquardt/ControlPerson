import { useEffect, useLayoutEffect, useState } from 'react';
import Icon from './Icon';

type Theme = 'light' | 'dark';
function savedTheme(): Theme | null {
  try {
    const value = localStorage.getItem('pc_theme');
    return value === 'light' || value === 'dark' ? value : null;
  } catch { return null; }
}
function systemTheme(): Theme {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}
export default function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(() => {
    const initial = document.documentElement.dataset.theme;
    return initial === 'light' || initial === 'dark' ? initial : savedTheme() || systemTheme();
  });
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#111916' : '#23654b');
  }, [theme]);
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const update = () => setTheme(savedTheme() || systemTheme());
    const storage = (event: StorageEvent) => { if (event.key === 'pc_theme' || event.key === null) update(); };
    media.addEventListener('change', update);
    window.addEventListener('storage', storage);
    return () => { media.removeEventListener('change', update); window.removeEventListener('storage', storage); };
  }, []);
  function toggle() {
    const next = theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('pc_theme', next); } catch { /* O tema continua funcionando nesta sessao. */ }
    setTheme(next);
  }
  return <button type="button" className="theme-toggle" aria-label="Modo escuro" aria-pressed={theme === 'dark'} title={theme === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro'} onClick={toggle}><Icon name={theme === 'dark' ? 'sun' : 'moon'} size={17} /><span>{theme === 'dark' ? 'Claro' : 'Escuro'}</span></button>;
}
