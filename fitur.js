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

// Jump bar: mark the chapter being read and keep its chip in view without moving the page.
const bar = document.querySelector('.fp-bar-in');
const chips = [...bar.querySelectorAll('.fp-chip')];
const chipFor = new Map(chips.map((a) => [a.hash.slice(1), a]));
// Side rail (wide screens): same job, plus a "03 / 09" counter.
const rail = document.querySelector('.fp-rail');
const railLinks = [...rail.querySelectorAll('a')];
const railCount = rail.querySelector('.fp-rail-count b');
const feats = [...document.querySelectorAll('.feat')];
const spy = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    const id = e.target.id;
    const a = chipFor.get(id);
    chips.forEach((c) => c.removeAttribute('aria-current'));
    a.setAttribute('aria-current', 'true');
    if (bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: a.offsetLeft - (bar.clientWidth - a.offsetWidth) / 2, behavior: reduce ? 'auto' : 'smooth' });
    railLinks.forEach((l) => (l.hash === `#${id}` ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current')));
    railCount.textContent = String(feats.indexOf(e.target) + 1).padStart(2, '0');
  }
}, { rootMargin: '-40% 0px -55% 0px' });
feats.forEach((s) => spy.observe(s));
// The rail shows only while the chapters fill the screen, not over the hero, the closing banner or the footer.
let railTick = 0;
const placeRail = () => {
  railTick = 0;
  const first = feats[0].getBoundingClientRect();
  const last = feats[feats.length - 1].getBoundingClientRect();
  rail.classList.toggle('is-on', first.top < innerHeight * 0.5 && last.bottom > innerHeight * 0.6);
  // colours follow the chapter actually behind the middle of the rail, so it stays legible across a light/navy edge
  const r = rail.getBoundingClientRect();
  const y = r.top + r.height / 2;
  const under = feats.find((f) => { const b = f.getBoundingClientRect(); return b.top <= y && b.bottom > y; });
  if (under) rail.dataset.tone = under.dataset.tone;
};
addEventListener('scroll', () => { if (!railTick) railTick = requestAnimationFrame(placeRail); }, { passive: true });
placeRail();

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
