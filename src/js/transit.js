import { gsap } from 'gsap';
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin';
import { $, $$, pad, reduceMotion, GLYPHS, session } from './utils.js';

gsap.registerPlugin(ScrambleTextPlugin);

/*
  Page transitions for a multi-page site.
  leave : eight bands slam shut from alternating sides, the HUD routes to the next page, then we navigate.
  enter : the next page paints already covered (inline <head> script adds html.is-transit), mounts the same
          bands closed and pulls them open. Home skips this: its boot screen is the entrance.
*/
const KEY = 'nxf-transit';
const LABELS = {
  '/': 'Home',
  '/vault/': 'The vault',
  '/implant/': 'Spec sheet',
  '/lab/': 'The lab',
  '/map/': 'Find a ripper',
  '/support/': 'Support',
  '/line/': 'Encrypted line',
  '/logs/': 'Street logs',
};
const norm = (path) => {
  const p = path.replace(/index\.html$/, '');
  return p.endsWith('/') ? p : `${p}/`;
};
const nameOf = (path) => LABELS[norm(path)] ?? 'Signal lost';
const from = (i) => (i % 2 ? 101 : -101); // odd bands come from the right

export function initTransit() {
  const root = document.documentElement;
  const el = document.createElement('div');
  el.className = 'pt';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `
    <div class="pt__slices">${'<i></i>'.repeat(8)}</div>
    <div class="pt__hud">
      <div class="pt__row mono"><span data-pt-route></span><span>NXF-OS v7.7.2 // relay</span></div>
      <b class="pt__to" data-pt-to></b>
      <span class="pt__bar"><i data-pt-bar></i></span>
      <div class="pt__row mono"><span data-pt-status></span><span><span data-pt-pct>000</span>%</span></div>
    </div>`;
  document.body.append(el);

  const slices = $$('.pt__slices i', el);
  const hud = $('.pt__hud', el);
  const route = $('[data-pt-route]', el);
  const to = $('[data-pt-to]', el);
  const bar = $('[data-pt-bar]', el);
  const status = $('[data-pt-status]', el);
  const pct = $('[data-pt-pct]', el);
  gsap.set(slices, { xPercent: from });

  let busy = false;

  /* ── enter: open the bands over the freshly loaded page ── */
  const open = () => {
    busy = false;
    session.remove(KEY);
    route.textContent = `Link // ${norm(location.pathname)}`;
    to.textContent = nameOf(location.pathname);
    status.textContent = 'Link established';
    pct.textContent = '100';
    gsap.killTweensOf([slices, hud, bar]);
    gsap.set(slices, { xPercent: 0 });
    gsap.set(hud, { opacity: 1 });
    gsap.set(bar, { scaleX: 1 });
    el.classList.add('is-on');
    root.classList.remove('is-transit');
    gsap
      .timeline({ onComplete: () => el.classList.remove('is-on') })
      .to(hud, { opacity: 0, duration: 0.2, ease: 'power1.in' }, 0.05)
      // bands keep travelling the way they came in
      .to(slices, { xPercent: (i) => -from(i), duration: 0.75, ease: 'expo.inOut', stagger: { each: 0.035, from: 'center' } }, 0.1);
  };

  if (root.classList.contains('is-transit')) {
    const boot = document.getElementById('boot');
    // home: the boot screen plays once per session; after that, home opens like any other page
    if (boot && session.get('nxf-booted')) boot.remove();
    if (document.getElementById('boot') || reduceMotion) {
      session.remove(KEY);
      root.classList.remove('is-transit');
    } else open();
  }

  // back/forward from the bfcache restores the page exactly as we left it: closed
  addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    if (el.classList.contains('is-on') || root.classList.contains('is-transit')) open();
  });

  /* ── leave: close the bands, then go ── */
  const leave = (url) => {
    busy = true;
    session.set(KEY, '1');
    if (reduceMotion) return location.assign(url.href);
    route.textContent = `Route // ${norm(location.pathname)} → ${norm(url.pathname)}`;
    to.textContent = '';
    status.textContent = 'Routing signal';
    const n = { v: 0 };
    el.classList.add('is-on');
    gsap
      .timeline({
        onComplete: () => {
          location.assign(url.href);
          // if the browser never leaves (blocked, offline), give the page back
          setTimeout(() => busy && document.visibilityState === 'visible' && open(), 8000);
        },
      })
      .fromTo(slices, { xPercent: from }, { xPercent: 0, duration: 0.55, ease: 'expo.inOut', stagger: { each: 0.03, from: 'edges' } })
      .fromTo(hud, { opacity: 0 }, { opacity: 1, duration: 0.15 }, '-=0.2')
      .to(to, { duration: 0.35, scrambleText: { text: nameOf(url.pathname), chars: GLYPHS, speed: 1.4 } }, '<')
      .fromTo(bar, { scaleX: 0 }, { scaleX: 1, duration: 0.35, ease: 'power2.in' }, '<')
      .to(n, { v: 100, duration: 0.35, ease: 'power2.in', onUpdate: () => (pct.textContent = pad(n.v, 3)) }, '<');
  };

  document.addEventListener('click', (e) => {
    if (busy || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest('a[href]');
    if (!a || a.hasAttribute('download') || a.hasAttribute('data-no-transit')) return;
    if (a.target && a.target !== '_self') return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin) return;
    // same page + anchor is a scroll, not a page change
    if (url.pathname === location.pathname && url.search === location.search && url.hash) return;
    e.preventDefault();
    leave(url);
  });
}
