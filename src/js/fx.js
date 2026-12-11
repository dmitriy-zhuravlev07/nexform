import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin';
import { $, $$, rand, reduceMotion, GLYPHS, session } from './utils.js';

gsap.registerPlugin(ScrollTrigger, ScrambleTextPlugin);

/* noise tiles generated once per visit: dark film grain for the background layer,
   near-white grain (--grain) for the light texture on type and accent fills.
   PNG-encoding random pixels is slow, so the first page encodes off the main thread (toBlob)
   and keeps the result in sessionStorage; every next page reuses it as is. */
const NOISE_KEY = 'nxf-noise';
function noiseCanvas(size, min, max) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = min + Math.random() * (max - min);
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}
function applyNoise(noiseUrl, grainUrl) {
  const el = $('.fx-noise');
  const noise = `url(${noiseUrl})`;
  if (el) el.style.backgroundImage = noise;
  document.documentElement.style.setProperty('--noise', noise); // the menu reuses the same grain
  document.documentElement.style.setProperty('--grain', `url(${grainUrl})`);
}
function initNoise() {
  try {
    const saved = JSON.parse(session.get(NOISE_KEY));
    if (saved) return applyNoise(...saved);
  } catch { /* corrupted entry: generate fresh tiles */ }
  const tiles = [noiseCanvas(256, 0, 255), noiseCanvas(180, 196, 255)];
  Promise.all(tiles.map((c) => new Promise((r) => c.toBlob(r)))).then((blobs) => {
    applyNoise(...blobs.map((b) => URL.createObjectURL(b)));
    const read = (b) =>
      new Promise((r) => {
        const fr = new FileReader();
        fr.onload = () => r(fr.result);
        fr.readAsDataURL(b);
      });
    Promise.all(blobs.map(read)).then((urls) => session.set(NOISE_KEY, JSON.stringify(urls)));
  });
}

/* RGB-split glitch on words */
export function glitchOnce(el, ms = 380) {
  el.classList.add('is-glitching');
  setTimeout(() => el.classList.remove('is-glitching'), ms);
}
function initGlitchText() {
  const els = $$('[data-glitch]');
  els.forEach((el) => el.addEventListener('pointerenter', () => glitchOnce(el)));
  if (!els.length || reduceMotion) return; // no glitch words on this page: no idle loop either
  const loop = () => {
    const visible = els.filter((el) => {
      const r = el.getBoundingClientRect();
      return r.bottom > 0 && r.top < innerHeight;
    });
    if (visible.length && !document.hidden) glitchOnce(visible[Math.floor(Math.random() * visible.length)], rand(180, 420));
    setTimeout(loop, rand(2200, 5200));
  };
  setTimeout(loop, 3000);
}

/* buttons: glitch layer + scrambled label on hover */
function initButtons() {
  $$('.btn').forEach((btn) => {
    const g = document.createElement('span');
    g.className = 'btn__glitch';
    btn.append(g);
    const label = $('.btn__label', btn);
    if (!label || reduceMotion) return;
    const text = label.textContent;
    label.style.minWidth = `${label.offsetWidth}px`;
    btn.addEventListener('pointerenter', () => {
      gsap.to(label, { duration: 0.5, scrambleText: { text, chars: GLYPHS, speed: 1.2 }, overwrite: true });
    });
  });
}

/* decode text when it scrolls into view */
export function scrambleIn(el, opts = {}) {
  const text = el.dataset.text || el.textContent;
  el.dataset.text = text;
  if (reduceMotion) return gsap.set(el, { opacity: 1 });
  return gsap.fromTo(
    el,
    { opacity: 0 },
    {
      opacity: 1,
      duration: opts.duration ?? Math.min(1.4, 0.4 + text.length * 0.025),
      delay: opts.delay ?? 0,
      ease: 'none',
      scrambleText: { text, chars: GLYPHS, revealDelay: 0.15, speed: 0.6 },
    }
  );
}
function initScrambleOnView() {
  $$('[data-scramble]').forEach((el) => {
    el.style.opacity = 0;
    ScrollTrigger.create({ trigger: el, start: 'top 92%', once: true, onEnter: () => scrambleIn(el) });
  });
}

/* occasional full-screen signal drop */
// a transform or filter turns an element into the containing block of its position:fixed
// descendants (ScrollTrigger pins, the vault dock and bottom sheet), which would make them jump;
// so the shake only lands on blocks of <main> that hold nothing fixed at that moment
// Only the few things that can be fixed inside <main> are checked: computing the style of every
// element of the page caused a visible hitch on phones each time a drop fired.
const FIXED_CANDIDATES = '.pin-spacer > *, .vt-dock, .vt-insp, .vt-sheet-bg';
const isFixed = (el) => getComputedStyle(el).position === 'fixed';
const shakeTargets = (main) =>
  main ? [...main.children].filter((el) => !(el.matches(FIXED_CANDIDATES) && isFixed(el)) && ![...el.querySelectorAll(FIXED_CANDIDATES)].some(isFixed)) : [];

function initSignalDrop() {
  if (reduceMotion) return;
  const drop = $('.fx-drop');
  const main = $('main');
  if (!drop) return;
  const colors = ['var(--accent)', 'var(--danger)', 'var(--ok)', '#fff'];
  const fire = () => {
    if (!document.hidden && !document.body.classList.contains('is-loading')) {
      const targets = shakeTargets(main);
      drop.innerHTML = '';
      const n = Math.floor(rand(2, 6));
      for (let i = 0; i < n; i++) {
        const bar = document.createElement('i');
        bar.style.top = `${rand(0, 100)}%`;
        bar.style.height = `${rand(1, 14)}px`;
        bar.style.background = colors[Math.floor(Math.random() * colors.length)];
        bar.style.transform = `translateX(${rand(-20, 20)}%)`;
        drop.append(bar);
      }
      drop.classList.add('is-on');
      targets.forEach((el) => el.classList.add('is-dropping'));
      const tl = gsap.timeline({
        onComplete: () => {
          drop.classList.remove('is-on');
          targets.forEach((el) => el.classList.remove('is-dropping'));
          gsap.set(targets, { clearProps: 'transform' });
        },
      });
      if (targets.length) {
        tl.to(targets, { x: rand(-8, 8), duration: 0.04, ease: 'steps(1)' })
          .to(targets, { x: rand(-4, 4), skewX: rand(-2, 2), duration: 0.05, ease: 'steps(1)' })
          .to(targets, { x: 0, skewX: 0, duration: 0.05, ease: 'steps(1)' });
      } else tl.to({}, { duration: 0.14 }); // nothing safe to shake: the bars still flash
    }
    setTimeout(fire, rand(9000, 17000));
  };
  setTimeout(fire, 7000);
}

/* soft rise-in for section content: [container, items inside it] */
const REVEALS = [
  ['.sec-head', 'h1 .tex, h2 .tex, .sec-head__brief'],
  ['.vt__meta', '.vt__meta > div'],
  ['.im__numbers', '.im__gauges, .im__sheet > div'],
  ['.im__install-grid', '.im__phase, .im__install-total, .im__log'],
  ['.im__ladder', '.im__rung'],
  ['.im__more', '.im__mini'],
  ['.lb-arc', '.lb-file, .lb-arc__viewer'],
  ['.lb-team', '.lb-rip'],
  ['.lb-join', '.lb-join__copy > *, .lb-join__req li'],
  ['.tx-sec', '.tx-sec__title, .tx-sec__lead, .tx-table, .tx-recalls, .tx-faq details, .tx-steps li, .tx-log__row, .tx-timeline li, .tx-ch, .tx-rules li, .tx-key'],
  ['.tx-log-e', '.tx-log-e__meta, .tx-log-e__body > *'],
  ['.tx-cta', '.tx-cta > *'],
  ['.lu__head', 'h2 .tex, .lu__lead, .lu__progress'],
  ['.cw__head', 'h2 .tex, .cw__lead, .cw__hud'],
  ['.lg__grid', '.lg__viewer, .lg__panel > *'],
  ['.pr__grid', '.pr__media'],
  ['.rs__left', 'h2 .tex, .rs__cd, .rs__stats > div'],
  ['.rs', '.rs__form, .rs__visual'],
  ['.fp__clause', null],
  ['.fp__doc', null],
  ['.ft__top', '.ft__top > *'],
];
function initReveal() {
  if (reduceMotion) return;
  REVEALS.forEach(([sel, items]) => {
    $$(sel).forEach((box) => {
      const els = items ? $$(items, box) : [box];
      if (!els.length) return;
      gsap.from(els, {
        y: 36,
        opacity: 0,
        duration: 0.9,
        ease: 'power3.out',
        stagger: 0.08,
        scrollTrigger: { trigger: box, start: 'top 82%', once: true },
      });
    });
  });
}

export function initFx() {
  initNoise();
  initGlitchText();
  initButtons();
  initScrambleOnView();
  initSignalDrop();
  initReveal();
  ScrollTrigger.refresh();
}
