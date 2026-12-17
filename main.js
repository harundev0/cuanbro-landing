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

// Hero video: a looping tour of every module's real screens. The window title follows the module on screen; the
// video only plays while visible, and stays on its first frame for reduced motion.
const heroVid = document.querySelector('.hero-video');
const heroTitle = heroVid.closest('.show-win').querySelector('.show-win-bar b');
const chapters = heroVid.dataset.chapters.split('|').map((c) => c.split(/:(.*)/s)).map(([t, n]) => [Number(t), n]);
heroVid.addEventListener('timeupdate', () => {
  const name = chapters.findLast(([t]) => t <= heroVid.currentTime)[1];
  if (heroTitle.textContent !== name) heroTitle.textContent = name;
});
if (reduce) heroVid.removeAttribute('autoplay');
new IntersectionObserver(([e]) => { if (!reduce) { if (e.isIntersecting) heroVid.play().catch(() => {}); else heroVid.pause(); } }).observe(heroVid);

// Module tour: each tab shows its module's real screenshot (data-shot) in the window.
const stage = document.getElementById('show-stage');
const showTabs = [...document.querySelectorAll('.show-tab')];
const win = stage.querySelector('.show-win');
const winBody = win.querySelector('.show-win-body');
const shot = win.querySelector('.show-shot');
const showCap = stage.querySelector('.show-cap');
// Tabs with data-shots play several real screens in turn. The fill animation of the active step is the timer:
// when it ends the next screen shows, so hover (or reduced motion, which drops the animation) holds the screen.
const reel = winBody.querySelector('.show-reel');
const reelImgs = reel.querySelector('.show-reel-imgs');
const reelSegs = reel.querySelector('.show-segs');
const reelGo = (i) => {
  [...reelImgs.children].forEach((im, k) => im.classList.toggle('is-on', k === i));
  [...reelSegs.children].forEach((s, k) => {
    s.classList.toggle('is-on', k === i);
    s.classList.toggle('is-done', k < i);
    s.toggleAttribute('aria-current', k === i);
  });
  reel.querySelector('.show-step-name').textContent = reelSegs.children[i].getAttribute('aria-label');
};
const reelIndex = (el) => [...reelSegs.children].indexOf(el.closest('button'));
reelSegs.addEventListener('animationend', (e) => reelGo((reelIndex(e.target) + 1) % reelSegs.children.length));
reelSegs.addEventListener('click', (e) => { if (e.target.closest('button')) reelGo(reelIndex(e.target)); });
new IntersectionObserver(([e]) => reel.classList.toggle('is-idle', !e.isIntersecting), { threshold: 0.4 }).observe(winBody);
let showSeq = 0;
const showFill = (tab) => {
  const d = tab.dataset;
  const name = tab.querySelector('b').textContent;
  win.querySelector('.show-win-bar b').textContent = name;
  // a late answer from an earlier tab must not land on this one
  const seq = ++showSeq;
  reel.hidden = !d.shots;
  if (d.shots) {
    const steps = d.steps.split('|');
    reelImgs.replaceChildren(...d.shots.split('|').map((src, k) => Object.assign(new Image(), { src, alt: `${name}: ${steps[k]}`, decoding: 'async' })));
    reelSegs.replaceChildren(...steps.map((s) => Object.assign(document.createElement('button'), { type: 'button', innerHTML: '<i></i>', ariaLabel: s })));
    reelGo(0);
    shot.hidden = true;
    return;
  }
  reelImgs.replaceChildren();
  reelSegs.replaceChildren();
  const img = new Image();
  img.onload = () => {
    if (seq !== showSeq) return;
    shot.src = img.src;
    shot.alt = `Tampilan modul ${name} di aplikasi CuanBro`;
    shot.hidden = false;
  };
  img.src = d.shot;
};
const showSelect = (tab) => {
  if (tab.getAttribute('aria-selected') === 'true') return;
  showTabs.forEach((t) => {
    const on = t === tab;
    t.setAttribute('aria-selected', String(on));
    t.tabIndex = on ? 0 : -1;
  });
  stage.setAttribute('aria-labelledby', tab.id);
  stage.style.setProperty('--tint', tab.style.getPropertyValue('--tint'));
  stage.style.setProperty('--tone', tab.style.getPropertyValue('--tone'));
  showCap.querySelector('b').textContent = tab.querySelector('b').textContent;
  showCap.querySelector('small').textContent = tab.dataset.sub;
  showCap.querySelector('a').href = tab.dataset.href;
  win.classList.add('is-out');
  setTimeout(() => { showFill(tab); win.classList.remove('is-out'); }, reduce ? 0 : 150);
};
showFill(showTabs[0]);
showTabs.forEach((t) => t.addEventListener('click', () => showSelect(t)));
stage.previousElementSibling.querySelector('[role="tablist"]').addEventListener('keydown', (e) => {
  const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
  if (!step) return;
  e.preventDefault();
  const i = showTabs.indexOf(document.activeElement);
  const next = showTabs[(i + step + showTabs.length) % showTabs.length];
  next.focus();
  next.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  showSelect(next);
});

// Live thing: how many sales pay back the Rp49.000 licence.
const PRICE = 49000;
const salesToPayBack = (komisi) => (komisi > 0 ? Math.ceil(PRICE / komisi) : null);
// "2.500,50" is 2500 rupiah: drop the decimals, keep the digits.
const rupiah = (text) => parseInt(text.split(',')[0].replace(/\D/g, ''), 10) || 0;
console.assert(rupiah('5.000') === 5000 && rupiah('2.500,50') === 2500 && rupiah('abc') === 0 && rupiah('-5000') === 5000, 'rupiah');
console.assert(salesToPayBack(5000) === 10 && salesToPayBack(49000) === 1 && salesToPayBack(7000) === 7 && salesToPayBack(0) === null, 'payback calc');
const komisi = document.getElementById('komisi');
const lunas = document.getElementById('lunas');
komisi.addEventListener('input', () => {
  const n = rupiah(komisi.value);
  const sales = salesToPayBack(n);
  komisi.value = n ? n.toLocaleString('id-ID') : '';
  komisi.style.width = `${Math.max(5, komisi.value.length) + 0.6}ch`;
  lunas.textContent = sales === null ? '… penjualan' : sales === 1 ? 'satu penjualan' : `${sales.toLocaleString('id-ID')} penjualan`;
  lunas.classList.remove('bump'); void lunas.offsetWidth; lunas.classList.add('bump');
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
  note.textContent = `Kamu akan mengunduh installer ${INSTALLERS[v].file} untuk ${label[v]}.`;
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
  document.getElementById('dl-label').textContent = 'Kirim link ke laptopku';
  note.textContent = 'CuanBro adalah aplikasi desktop. Buka link ini di laptop untuk mengunduh.';
  dlForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const url = location.origin + location.pathname;
    try {
      if (navigator.share) await navigator.share({ title: document.title, url });
      else { await navigator.clipboard.writeText(url); note.textContent = 'Link tersalin. Kirim ke dirimu sendiri, lalu buka di laptop.'; }
    } catch (err) {
      if (err.name !== 'AbortError') note.textContent = `Salin link ini lalu buka di laptop: ${url}`;
    }
  });
} else {
  setOs(/Mac/i.test(ua) ? 'mac' : /Linux|X11/i.test(ua) ? 'linux' : 'windows');
  dlForm.addEventListener('submit', (e) => {
    e.preventDefault();
    note.textContent = `Unduhan ${label[osValue]} dimulai. Buka file ${INSTALLERS[osValue].file} untuk memasang CuanBro.`;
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
