document.documentElement.classList.add('js');

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Entrances: parts rise once when they enter, staggered within their group (same as the landing page).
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
// Safety net: never leave on-screen content hidden if the observer never fires.
setTimeout(() => rises.forEach((el) => { if (el.getBoundingClientRect().top < innerHeight) el.classList.add('in'); }), 2500);

// Nav gets its line once the page scrolls.
const nav = document.querySelector('.nav');
const onScrollNav = () => nav.classList.toggle('is-scrolled', scrollY > 8);
addEventListener('scroll', onScrollNav, { passive: true });
onScrollNav();

// Walkthrough: each step plays for a few seconds while the chapter is on screen, the screen follows.
// A click or arrow key takes over and stops the auto-play for that chapter.
document.querySelectorAll('[data-walk]').forEach((walk) => {
  const tabs = [...walk.querySelectorAll('[role="tab"]')];
  const panels = tabs.map((t) => document.getElementById(t.getAttribute('aria-controls')));
  let at = 0;
  const show = (i, focus = false) => {
    at = (i + tabs.length) % tabs.length;
    tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === at)); t.tabIndex = k === at ? 0 : -1; t.classList.toggle('is-done', k < at); });
    // on phones the stepper scrolls sideways: keep the active step in view without moving the page
    const row = tabs[at].parentElement;
    if (row.scrollWidth > row.clientWidth) row.scrollTo({ left: tabs[at].offsetLeft - (row.clientWidth - tabs[at].offsetWidth) / 2, behavior: reduce ? 'auto' : 'smooth' });
    panels.forEach((p, k) => p.classList.toggle('is-on', k === at));
    if (focus) tabs[at].focus();
  };
  const takeOver = () => { walk.dataset.manual = '1'; walk.classList.remove('is-auto'); };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => { takeOver(); show(i); });
    t.addEventListener('keydown', (e) => {
      const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      const jump = { Home: 0, End: tabs.length - 1 }[e.key];
      if (step === undefined && jump === undefined) return;
      e.preventDefault(); takeOver();
      show(jump ?? at + step, true);
    });
    // The active step's bar fills over 5s (CSS); when it is full, move on.
    t.querySelector('.step-bar i').addEventListener('animationend', () => { if (walk.classList.contains('is-auto')) show(at + 1); });
  });
  show(0);
  if (!reduce) {
    new IntersectionObserver(([e]) => walk.classList.toggle('is-auto', e.isIntersecting && !walk.dataset.manual), { threshold: 0.35 }).observe(walk);
  }
});

// Placeholders: drop a file at the path in data-src (assets/fitur/...) and it replaces the placeholder on its own.
const player = reduce ? null : new IntersectionObserver((entries) => {
  for (const { target: v, isIntersecting } of entries) {
    if (isIntersecting) v.play().catch(() => {});
    else v.pause();
  }
}, { threshold: 0.5 });
document.querySelectorAll('.ph-shot[data-src]').forEach((el) => {
  if (el.dataset.src.endsWith('.mp4')) {
    // a finished result video, shown whole on a dark stage
    const v = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, preload: 'metadata' });
    v.setAttribute('aria-label', el.dataset.alt);
    v.addEventListener('loadedmetadata', () => { el.replaceChildren(v); el.classList.add('is-real', 'is-video'); player?.observe(v); }, { once: true });
    v.src = el.dataset.src;
    return;
  }
  const img = new Image();
  img.alt = el.dataset.alt;
  img.onload = () => { el.replaceChildren(img); el.classList.add('is-real'); };
  img.src = el.dataset.src;
});
document.querySelectorAll('.phone-screen[data-src]').forEach((el) => {
  const v = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, preload: 'metadata' });
  v.setAttribute('aria-label', el.dataset.label);
  v.addEventListener('loadedmetadata', () => { el.replaceChildren(v); el.classList.add('is-real'); player?.observe(v); }, { once: true });
  v.src = el.dataset.src;
});
document.querySelectorAll('.phone-screen.is-real video').forEach((v) => player?.observe(v));

// DNA Product Lock switch (Video UGC page only).
const lock = document.getElementById('lock');
lock?.querySelector('#lock-switch').addEventListener('click', (e) => {
  const sw = e.currentTarget;
  const on = sw.getAttribute('aria-checked') !== 'true';
  sw.setAttribute('aria-checked', String(on));
  lock.dataset.locked = String(on);
  document.getElementById('lock-word').textContent = on ? 'stays the same' : 'keeps changing';
  document.getElementById('lock-value').textContent = on ? 'Locked. Try switching it off.' : 'Unlocked. The product can change.';
});
