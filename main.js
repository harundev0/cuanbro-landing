document.documentElement.classList.add('js');

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Hero headline: wrap each word so it can rise in on load (text stays readable without JS).
document.querySelectorAll('[data-words]').forEach((h) => {
  let i = 0;
  [...h.childNodes].forEach((node) => {
    if (node.nodeType !== 3) return;
    const frag = document.createDocumentFragment();
    node.textContent.split(/(\s+)/).forEach((part) => {
      if (!part) return;
      if (/^\s+$/.test(part)) { frag.append(part); return; }
      const w = document.createElement('span');
      w.className = 'w'; w.style.setProperty('--i', i++); w.textContent = part;
      frag.append(w);
    });
    node.replaceWith(frag);
  });
});

// Entrances: parts rise once when they enter, staggered within their group.
const io = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    e.target.classList.add('in');
    io.unobserve(e.target);
  }
}, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });

const rises = [...document.querySelectorAll('.rise')];
rises.forEach((el) => {
  const i = [...el.parentElement.children].filter((c) => c.classList.contains('rise')).indexOf(el);
  el.style.setProperty('--d', `${Math.min(i, 5) * 80}ms`);
  io.observe(el);
});
// The hero stage opens on load, not on scroll.
requestAnimationFrame(() => setTimeout(() => document.querySelector('.shutter').classList.add('in'), 120));
// Safety net: never leave on-screen content hidden if the observer never fires.
setTimeout(() => rises.forEach((el) => { if (el.getBoundingClientRect().top < innerHeight) el.classList.add('in'); }), 2500);

// Nav gets its line once the page scrolls.
const nav = document.querySelector('.nav');
const onScrollNav = () => nav.classList.toggle('is-scrolled', scrollY > 8);
addEventListener('scroll', onScrollNav, { passive: true });
onScrollNav();

// Hero video: each tabbed main module has its own short video; they play one after another and loop. A tab
// loads its video; the active tab fills as it plays. Plays only while visible, holds still for reduced motion.
const heroVid = document.querySelector('.hero-video');
const heroTitle = heroVid.closest('.show-win').querySelector('.show-win-bar b');
const heroTabs = [...document.querySelectorAll('.hero-tab')];
let heroOn = heroTabs[0];
const heroPick = (tab) => {
  heroOn = tab;
  heroTabs.forEach((t) => { t.setAttribute('aria-pressed', String(t === tab)); t.style.setProperty('--p', 0); });
  heroTitle.textContent = tab.textContent.trim();
  // on phones the tab row scrolls sideways: keep the active tab in view (scrollIntoView would move the page too)
  const row = tab.parentElement;
  row.scrollTo({ left: tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2, behavior: reduce ? 'auto' : 'smooth' });
  heroVid.src = tab.dataset.src;
  if (!reduce) heroVid.play().catch(() => {});
};
heroVid.addEventListener('timeupdate', () => {
  if (heroVid.duration) heroOn.style.setProperty('--p', heroVid.currentTime / heroVid.duration);
});
heroVid.addEventListener('ended', () => heroPick(heroTabs[(heroTabs.indexOf(heroOn) + 1) % heroTabs.length]));
heroTabs.forEach((t) => t.addEventListener('click', () => heroPick(t)));
// phones: the 16:9 tour is small in a portrait column, so offer full screen (iOS Safari only has webkitEnterFullscreen)
document.querySelector('.hero-full').addEventListener('click', () => {
  const go = heroVid.requestFullscreen ? heroVid.requestFullscreen() : Promise.resolve(heroVid.webkitEnterFullscreen?.());
  go.then(() => screen.orientation?.lock?.('landscape')).catch(() => {});
  heroVid.play().catch(() => {});
});
if (reduce) heroVid.removeAttribute('autoplay');
new IntersectionObserver(([e]) => { if (!reduce) { if (e.isIntersecting) heroVid.play().catch(() => {}); else heroVid.pause(); } }).observe(heroVid);

// Module rows drift sideways like a marquee. One copy of the cards is appended so the loop has no seam; the copy is
// hidden from assistive tech and the tab order. Without script, or for reduced motion, a row just scrolls by hand.
if (!reduce) document.querySelectorAll('[data-mq]').forEach((mq) => {
  const track = mq.querySelector('.mq-track');
  [...track.children].forEach((li) => {
    const copy = li.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    copy.inert = true;
    track.append(copy);
  });
  mq.classList.add('is-on');
});

// FAQ: one answer open at a time.
const fqs = [...document.querySelectorAll('.fq')];
fqs.forEach((b) => b.addEventListener('click', () => {
  const open = b.getAttribute('aria-expanded') === 'true';
  fqs.forEach((o) => { o.setAttribute('aria-expanded', 'false'); document.getElementById(o.getAttribute('aria-controls')).hidden = true; });
  if (!open) { b.setAttribute('aria-expanded', 'true'); document.getElementById(b.getAttribute('aria-controls')).hidden = false; }
}));

// Download: pick the visitor's OS, then download its installer.
// shortcut: installer paths are placeholders, replace with the real release URLs before launch.
const INSTALLERS = {
  windows: { url: 'downloads/CuanBro_x64-setup.exe', file: '.exe' },
  mac: { url: 'downloads/CuanBro_universal.dmg', file: '.dmg' },
  linux: { url: 'downloads/CuanBro_amd64.deb', file: '.deb' },
};
const label = { windows: 'Windows', mac: 'macOS', linux: 'Linux' };
const note = document.getElementById('cta-note');
const osBtn = document.getElementById('os-btn');
const osList = document.getElementById('os-list');
const opts = [...osList.querySelectorAll('[role="option"]')];
let osValue = 'windows';
let active = 0;

const setOs = (v) => {
  osValue = v;
  opts.forEach((o) => o.setAttribute('aria-selected', String(o.dataset.value === v)));
  document.getElementById('os-label').textContent = label[v];
  document.querySelector('#os-ico use').setAttribute('href', `#os-${v}`);
  osBtn.setAttribute('aria-label', `Sistem operasi: ${label[v]}`);
  note.textContent = `You will download the ${INSTALLERS[v].file} installer for ${label[v]}.`;
};
const setActive = (i) => {
  active = (i + opts.length) % opts.length;
  opts.forEach((o, k) => o.classList.toggle('is-active', k === active));
  osList.setAttribute('aria-activedescendant', opts[active].id);
};
const openList = () => {
  osList.hidden = false;
  osBtn.setAttribute('aria-expanded', 'true');
  setActive(opts.findIndex((o) => o.dataset.value === osValue));
  requestAnimationFrame(() => osList.classList.add('open'));
  osList.focus();
};
const closeList = (refocus = true) => {
  if (osList.hidden) return;
  osList.classList.remove('open');
  osBtn.setAttribute('aria-expanded', 'false');
  setTimeout(() => { if (!osList.classList.contains('open')) osList.hidden = true; }, 180);
  if (refocus) osBtn.focus();
};
const choose = (i) => { setOs(opts[i].dataset.value); closeList(); };

osBtn.addEventListener('click', () => (osList.hidden ? openList() : closeList()));
osBtn.addEventListener('keydown', (e) => { if (['ArrowDown', 'ArrowUp'].includes(e.key)) { e.preventDefault(); openList(); } });
osList.addEventListener('keydown', (e) => {
  const keys = { ArrowDown: () => setActive(active + 1), ArrowUp: () => setActive(active - 1), Home: () => setActive(0), End: () => setActive(opts.length - 1), Enter: () => choose(active), ' ': () => choose(active), Escape: () => closeList() };
  if (keys[e.key]) { e.preventDefault(); keys[e.key](); } else if (e.key === 'Tab') closeList(false);
});
opts.forEach((o, i) => {
  o.addEventListener('click', () => choose(i));
  o.addEventListener('pointermove', () => setActive(i));
});
document.addEventListener('pointerdown', (e) => { if (!e.target.closest('#os-pick')) closeList(false); });

const ua = navigator.userAgent;
// iPadOS reports itself as a Mac, so touch points decide.
const isPhone = /Android|iPhone|iPad|iPod/i.test(ua) || (/Mac/i.test(ua) && navigator.maxTouchPoints > 1);
const dlForm = document.getElementById('dl-form');
if (isPhone) {
  // CuanBro is a desktop app: a phone visitor takes the link to their laptop instead of an installer.
  document.getElementById('os-pick').hidden = true;
  document.getElementById('dl-label').textContent = 'Send the link to my laptop';
  note.textContent = 'CuanBro is a desktop app. Open this link on your laptop to download it.';
  dlForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const url = location.origin + location.pathname;
    try {
      if (navigator.share) await navigator.share({ title: document.title, url });
      else { await navigator.clipboard.writeText(url); note.textContent = 'Link copied. Send it to yourself, then open it on your laptop.'; }
    } catch (err) {
      if (err.name !== 'AbortError') note.textContent = `Copy this link and open it on your laptop: ${url}`;
    }
  });
} else {
  setOs(/Mac/i.test(ua) ? 'mac' : /Linux|X11/i.test(ua) ? 'linux' : 'windows');
  dlForm.addEventListener('submit', (e) => {
    e.preventDefault();
    note.textContent = `The ${label[osValue]} download has started. Open the ${INSTALLERS[osValue].file} file to install CuanBro.`;
    location.href = INSTALLERS[osValue].url;
  });
}
if (!isPhone) document.querySelectorAll('a[data-os]').forEach((a) => a.addEventListener('click', () => setOs(a.dataset.os)));

// Who it is for: one persona at a time, arrow keys move between tabs (all panels show without script).
const ptabs = [...document.querySelectorAll('.persona-tab')];
const showPersona = (tab, focus = false) => {
  ptabs.forEach((t) => {
    const on = t === tab;
    t.setAttribute('aria-selected', String(on));
    t.tabIndex = on ? 0 : -1;
    const panel = document.getElementById(t.getAttribute('aria-controls'));
    panel.hidden = !on;
    panel.classList.toggle('is-in', on);
  });
  if (focus) tab.focus();
};
ptabs.forEach((t, i) => {
  t.addEventListener('click', () => showPersona(t));
  t.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); showPersona(ptabs[e.key === 'Home' ? 0 : ptabs.length - 1], true); }
    else if (step) { e.preventDefault(); showPersona(ptabs[(i + step + ptabs.length) % ptabs.length], true); }
  });
});
if (ptabs.length) showPersona(ptabs[0]);
