// Text pages: /support/, /line/, /logs/ — accordions, sticky contents, the handshake terminal, log filters.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { $, $$, reduceMotion, startClock, hms } from './utils.js';

gsap.registerPlugin(ScrollTrigger);

/* FAQ: <details> that open and close with a height tween; one answer open per list */
function initFaq(root) {
  const close = (d) => {
    const body = $('.tx-faq__a', d);
    if (reduceMotion) return (d.open = false);
    gsap.killTweensOf(body);
    gsap.to(body, { height: 0, duration: 0.35, ease: 'power2.inOut', onComplete: () => { d.open = false; gsap.set(body, { clearProps: 'height' }); } });
  };
  const open = (d) => {
    const body = $('.tx-faq__a', d);
    d.open = true;
    if (reduceMotion) return;
    gsap.killTweensOf(body);
    gsap.fromTo(body, { height: 0 }, { height: 'auto', duration: 0.45, ease: 'power3.out', clearProps: 'height' });
    gsap.fromTo($$('p', body), { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.4, delay: 0.1, overwrite: true });
  };
  $$('[data-faq]', root).forEach((list) => {
    const items = $$('details', list);
    items.forEach((d) => {
      $('summary', d).addEventListener('click', (e) => {
        e.preventDefault();
        if (d.open) return close(d);
        items.forEach((o) => o !== d && o.open && close(o));
        open(d);
      });
    });
  });
}

/* contents: highlight the section in view */
function initToc(root) {
  const links = $$('[data-toc]', root);
  if (!links.length) return;
  // phones: the contents fold into a sticky drop-down bar that names the section you are in
  const toc = links[0].closest('.tx__toc');
  toc.insertAdjacentHTML(
    'afterbegin',
    `<button class="tx__toc-drop" type="button" aria-expanded="false">
       <span data-toc-n>01</span><b data-toc-cur></b><i aria-hidden="true"></i>
     </button>`
  );
  const drop = $('.tx__toc-drop', toc);
  const fold = (v) => {
    toc.classList.toggle('is-open', v);
    drop.setAttribute('aria-expanded', String(v));
  };
  drop.addEventListener('click', () => fold(!toc.classList.contains('is-open')));
  links.forEach((a) => a.addEventListener('click', () => fold(false)));
  document.addEventListener('click', (e) => !toc.contains(e.target) && fold(false));
  addEventListener('keydown', (e) => e.key === 'Escape' && fold(false));
  const set = (id) => {
    links.forEach((a) => a.classList.toggle('is-active', a.dataset.toc === id));
    const on = links.find((a) => a.dataset.toc === id);
    $('[data-toc-n]', drop).textContent = $('span', on).textContent;
    $('[data-toc-cur]', drop).textContent = on.textContent.replace($('span', on).textContent, '').trim();
  };
  links.forEach((a) => {
    const sec = document.getElementById(a.dataset.toc);
    if (!sec) return;
    ScrollTrigger.create({ trigger: sec, start: 'top 45%', end: 'bottom 45%', onToggle: (self) => self.isActive && set(a.dataset.toc) });
  });
  set(links[0].dataset.toc);
}

/* line page: a fake handshake typed out line by line, then a ticking latency readout */
function initTerminal(root) {
  const out = $('[data-tx-term]', root);
  if (!out) return;
  const lines = [
    ['> resolve nxf-line.obsidian.bay', ''],
    ['  route 7 hops // relay ', 'Harbor-04', 'acc'],
    ['> exchange keys', ''],
    ['  X25519 ', 'ok', 'ok'],
    ['> verify fingerprint 7F3A 0E19 C2D4 8B60', ''],
    ['  signature ', 'valid', 'ok'],
    ['> open channel #NXF-CARE', ''],
    ['  a human is listening. ', 'go ahead.', 'acc'],
  ];
  const html = (n, partial = '') =>
    lines
      .slice(0, n)
      .map(([a, b, cls]) => (b ? `${a}<span class="${cls}">${b}</span>` : a))
      .join('\n') + (partial ? `\n${partial}` : '') + '<span class="caret"></span>';
  if (reduceMotion) {
    out.innerHTML = html(lines.length);
    return;
  }
  let i = 0;
  const next = () => {
    if (i >= lines.length) return;
    const [a, b] = lines[i];
    const full = a + (b || '');
    const o = { n: 0 };
    gsap.to(o, {
      n: full.length,
      duration: full.length * 0.018,
      ease: 'none',
      onUpdate: () => (out.innerHTML = html(i, full.slice(0, Math.round(o.n)))),
      onComplete: () => {
        i++;
        out.innerHTML = html(i);
        gsap.delayedCall(a.startsWith('>') ? 0.25 : 0.45, next);
      },
    });
  };
  out.innerHTML = html(0);
  ScrollTrigger.create({ trigger: out, start: 'top 90%', once: true, onEnter: () => gsap.delayedCall(0.6, next) });

  const ping = $('[data-tx-ping]', root);
  setInterval(() => (ping.textContent = `${11 + Math.round(Math.random() * 9)} ms`), 1400);
}

/* logs page: filter by implant line */
function initLogFilter(root) {
  const bar = $('[data-log-filter]', root);
  if (!bar) return;
  const items = $$('.tx-log-e', root);
  bar.addEventListener('click', (e) => {
    const b = e.target.closest('[data-line]');
    if (!b) return;
    const line = b.dataset.line;
    $$('[data-line]', bar).forEach((x) => x.setAttribute('aria-pressed', x === b));
    const shown = [];
    items.forEach((it) => {
      const on = line === 'all' || it.dataset.line === line;
      it.classList.toggle('is-off', !on);
      if (on) shown.push(it);
    });
    if (!reduceMotion) gsap.fromTo(shown, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.06, ease: 'power3.out' });
    ScrollTrigger.refresh();
  });
}

export function initText() {
  const root = $('[data-tx]');
  if (!root) return;
  initFaq(root);
  initToc(root);
  initTerminal(root);
  initLogFilter(root);

  startClock($('[data-tx-clock]', root), hms);

  if (reduceMotion) return;
  // hero intro
  gsap.from($$('.tx__title .tex', root), { yPercent: 110, duration: 1, ease: 'power4.out', stagger: 0.08, delay: 0.15 });
  gsap.from($$('.tx__lead, .tx__jump-card, .tx-term, .tx-filter', root), { opacity: 0, y: 24, duration: 0.8, ease: 'power3.out', stagger: 0.08, delay: 0.4 });
  gsap.from($('.tx__bgword', root), { opacity: 0, x: 60, duration: 1.4, ease: 'power3.out', delay: 0.2 });
}
