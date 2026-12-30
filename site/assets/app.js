(() => {
  const $ = (q, el = document) => el.querySelector(q);
  const $$ = (q, el = document) => [...el.querySelectorAll(q)];

  const navBtn = $('.navbtn');
  const nav = $('#nav');
  const setNav = open => {
    nav.classList.toggle('open', open);
    navBtn.setAttribute('aria-expanded', open);
  };
  navBtn.addEventListener('click', () => setNav(!nav.classList.contains('open')));
  nav.addEventListener('click', e => { if (e.target.closest('a')) setNav(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('open')) { setNav(false); navBtn.focus(); }
  });

  // The "Join as a chef" message on the home page. It opens once per visit, after the loading screen.
  const pop = $('.joinpop');
  if (pop?.showModal) {
    let shown = false;
    try { shown = sessionStorage.getItem('joinpop') === '1'; } catch {}
    const open = () => {
      if (document.documentElement.classList.contains('loading') || nav.classList.contains('open')) return setTimeout(open, 500);
      pop.showModal();
      try { sessionStorage.setItem('joinpop', '1'); } catch {}
    };
    if (!shown) setTimeout(open, 1500);
    pop.addEventListener('click', e => { if (e.target === pop || e.target.closest('[data-close]')) pop.close(); });
  }

  const filters = $$('[data-filter]');
  if (!filters.length) return;
  const filter = id => {
    filters.forEach(b => {
      const on = b.dataset.filter === id;
      b.setAttribute('aria-pressed', on);
      if (on) b.parentElement.scrollLeft = b.offsetLeft - b.parentElement.offsetLeft - 18;
    });
    $$('[data-group]').forEach(g => { g.hidden = id !== 'all' && g.dataset.group !== id; });
  };
  const fromHash = () => {
    const id = location.hash.slice(1);
    if (filters.some(b => b.dataset.filter === id)) filter(id);
  };
  filters.forEach(b => b.addEventListener('click', () => {
    filter(b.dataset.filter);
    history.replaceState(null, '', `#${b.dataset.filter}`);
    const bars = ['.head', '.chips'].map(q => $(q)).filter(el => getComputedStyle(el).position === 'sticky');
    const top = $('.menuband').getBoundingClientRect().top + scrollY - bars.reduce((h, el) => h + el.offsetHeight, 0);
    if (scrollY > top) scrollTo({ top });
  }));
  addEventListener('hashchange', fromHash);
  fromHash();
})();
