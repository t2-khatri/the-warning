/* nav.js: the phone menu in the shared header.
   Without JavaScript the links are simply always visible.
   With it, small screens get a "Menu" button that opens and closes the links. */
(function () {
  const header = document.querySelector('.site-header');
  const btn = document.querySelector('.menu-btn');
  const nav = document.getElementById('site-nav');
  if (!header || !btn || !nav) return;

  const small = window.matchMedia('(max-width: 600px)');
  header.classList.add('js-nav');

  // Opens or closes the menu and keeps aria-expanded in step, so screen readers know its state.
  function setOpen(open) {
    btn.setAttribute('aria-expanded', String(open));
    nav.hidden = small.matches && !open;
  }

  // On wide screens the links are always shown; on phones they start closed.
  function sync() { setOpen(false); }

  btn.addEventListener('click', () => setOpen(btn.getAttribute('aria-expanded') !== 'true'));

  // Escape closes the menu and returns focus to the button.
  nav.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { setOpen(false); btn.focus(); }
  });

  // Choosing a link or clicking elsewhere closes it.
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
  document.addEventListener('click', (e) => { if (!header.contains(e.target)) setOpen(false); });

  if (small.addEventListener) small.addEventListener('change', sync);
  sync();
})();
