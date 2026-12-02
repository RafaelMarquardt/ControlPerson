// Executado antes da interface para aplicar o tema sem piscar a tela clara.
(() => {
  let saved;
  try { saved = localStorage.getItem('pc_theme'); } catch { /* Preferencia do sistema se o armazenamento estiver indisponivel. */ }
  const theme = saved === 'light' || saved === 'dark' ? saved : window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#111916' : '#23654b');
})();
