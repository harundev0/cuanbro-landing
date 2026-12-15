document.documentElement.classList.add('js');

// Theme toggle: the <head> script already applied the saved or system theme; this flips and saves it.
const themeBtn = document.querySelector('.theme-btn');
if (themeBtn) {
  const root = document.documentElement;
  const sync = () => themeBtn.setAttribute('aria-pressed', String(root.dataset.theme === 'dark'));
  sync();
  themeBtn.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('theme', root.dataset.theme); } catch (e) { /* private mode: theme just won't persist */ }
    sync();
  });
}

// Fitur dropdown in the top nav (disclosure pattern): tap/click toggles, Esc, Tab-out and outside clicks close.
document.querySelectorAll('.nav-dd').forEach((dd) => {
  const btn = dd.querySelector('.nav-dd-btn');
  const links = [...dd.querySelectorAll('.nav-dd-menu a')];
  const isOpen = () => btn.getAttribute('aria-expanded') === 'true';
  const set = (open) => { btn.setAttribute('aria-expanded', String(open)); dd.classList.toggle('is-open', open); };
  btn.addEventListener('click', () => set(!isOpen()));
  btn.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowDown') return;
    e.preventDefault();
    e.stopPropagation(); // the menu's own arrow handler would move past the first link
    set(true);
    links[0].focus();
  });
  dd.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen()) { set(false); btn.focus(); return; }
    const i = links.indexOf(document.activeElement);
    if (i < 0 || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
    e.preventDefault();
    links[(i + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length].focus();
  });
  dd.addEventListener('focusout', (e) => { if (!dd.contains(e.relatedTarget)) set(false); });
  document.addEventListener('pointerdown', (e) => { if (isOpen() && !dd.contains(e.target)) set(false); });
});

// Phone menu: the hamburger shows the whole nav as a panel under the header.
const header = document.querySelector('.nav');
const burger = document.querySelector('.nav-burger');
if (burger) {
  const setMenu = (open) => { burger.setAttribute('aria-expanded', String(open)); header.classList.toggle('is-menu', open); };
  burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  header.querySelectorAll('nav a').forEach((a) => a.addEventListener('click', () => setMenu(false))); // in-page anchors
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && header.classList.contains('is-menu')) { setMenu(false); burger.focus(); } });
  document.addEventListener('pointerdown', (e) => { if (header.classList.contains('is-menu') && !header.contains(e.target)) setMenu(false); });
  matchMedia('(min-width: 721px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });
}
