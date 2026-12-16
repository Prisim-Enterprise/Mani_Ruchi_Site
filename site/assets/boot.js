// Runs before the page is drawn, so nothing flashes. Without it, every page shows as a plain, still page.
(() => {
  const root = document.documentElement;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  root.classList.add('motion');
  if (!root.classList.contains('home') || location.hash) return;
  try {
    if (sessionStorage.getItem('served')) return;
    sessionStorage.setItem('served', '1');
  } catch { return; }
  root.classList.add('loading');
  // motion.js normally ends the loading screen. This is the latest it can end.
  setTimeout(() => root.classList.remove('loading'), 5000);
})();
