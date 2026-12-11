import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { $, $$, rand, pad, reduceMotion, finePointer, GLYPHS, local, startClock, hms } from './utils.js';
import { scrambleIn, glitchOnce } from './fx.js';

gsap.registerPlugin(ScrollTrigger);

/* ───── ring tick marks ───── */
function buildTicks(hero) {
  const g = $('[data-ring-ticks]', hero);
  if (!g) return;
  const NS = 'http://www.w3.org/2000/svg';
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const long = i % 6 === 0;
    const r1 = 49.5;
    const r2 = long ? 47.2 : 48.4;
    const l = document.createElementNS(NS, 'line');
    l.setAttribute('x1', 50 + Math.cos(a) * r1);
    l.setAttribute('y1', 50 + Math.sin(a) * r1);
    l.setAttribute('x2', 50 + Math.cos(a) * r2);
    l.setAttribute('y2', 50 + Math.sin(a) * r2);
    g.append(l);
  }
}

/* ───── live telemetry + ECG sparkline ───── */
function initTelemetry(hero) {
  const sync = $('[data-tele="sync"]', hero);
  const lat = $('[data-tele="lat"]', hero);
  const bpm = $('[data-tele="bpm"]', hero);
  // reduced motion: the readouts keep the values from the markup
  if (!reduceMotion) {
    setInterval(() => {
      if (document.hidden) return;
      sync.innerHTML = `${rand(97.4, 99.3).toFixed(1)}<small>%</small>`;
      lat.innerHTML = `${rand(0.6, 1.1).toFixed(1)}<small>ms</small>`;
      bpm.innerHTML = `${Math.round(rand(68, 79))}<small>bpm</small>`;
    }, 1100);
  }

  const canvas = $('[data-spark]', hero);
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  const pts = new Array(120).fill(H * 0.6);
  let t = 0;
  const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();

  const beat = (p) => {
    // simple PQRST-ish shape over 0..1
    if (p < 0.1) return Math.sin(p * Math.PI * 10) * 0.08;
    if (p > 0.16 && p < 0.19) return -0.15;
    if (p >= 0.19 && p < 0.23) return 0.95;
    if (p >= 0.23 && p < 0.27) return -0.35;
    if (p > 0.4 && p < 0.55) return Math.sin(((p - 0.4) / 0.15) * Math.PI) * 0.16;
    return 0;
  };
  const step = () => {
    t += 1;
    pts.push(H * 0.62 - beat((t % 64) / 64) * H * 0.55 + rand(-1.2, 1.2));
    pts.shift();
  };
  const paint = () => {
    ctx.clearRect(0, 0, W, H);
    ctx.lineWidth = 2;
    ctx.strokeStyle = accent;
    ctx.shadowColor = accent;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    pts.forEach((y, i) => {
      const x = (i / (pts.length - 1)) * W;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    });
    ctx.stroke();
  };

  if (reduceMotion) {
    // one still trace instead of a running one
    pts.forEach(step);
    return paint();
  }

  // the loop only runs while the hero is on screen and the tab is visible
  let raf = 0;
  let onScreen = true;
  const frame = () => {
    step();
    paint();
    raf = requestAnimationFrame(frame);
  };
  const toggleLoop = () => {
    cancelAnimationFrame(raf);
    raf = onScreen && !document.hidden ? requestAnimationFrame(frame) : 0;
  };
  ScrollTrigger.create({ trigger: hero, start: 'top bottom', end: 'bottom top', onToggle: (s) => { onScreen = s.isActive; toggleLoop(); } });
  document.addEventListener('visibilitychange', toggleLoop);
  toggleLoop();
}

/* ───── countdown to the (fictional) drop ───── */
// drives every [data-countdown] on the page (hero + reserve) from one shared target
function initCountdown() {
  const boxes = $$('[data-countdown]');
  if (!boxes.length) return;
  const KEY = 'nxf-drop-target';
  let target = Number(local.get(KEY));
  if (!target || target < Date.now()) {
    target = Date.now() + (23 * 24 + 14) * 3600e3 + 37 * 60e3;
    local.set(KEY, String(target));
  }
  const els = boxes.map((box) => ({ d: $('[data-cd="d"]', box), h: $('[data-cd="h"]', box), m: $('[data-cd="m"]', box), s: $('[data-cd="s"]', box) }));
  const tick = () => {
    const ms = Math.max(0, target - Date.now());
    els.forEach((el) => {
      el.d.textContent = pad(ms / 864e5);
      el.h.textContent = pad((ms / 36e5) % 24);
      el.m.textContent = pad((ms / 6e4) % 60);
      el.s.textContent = pad((ms / 1e3) % 60);
    });
  };
  tick();
  setInterval(tick, 1000);
}

function initClock(hero) {
  startClock($('[data-clock]', hero), (d) => `LOCAL ${hms(d)} // 2086`);
}

/* ───── marquee ───── */
function initTicker(hero) {
  const track = $('[data-ticker]', hero);
  if (!track) return;
  track.innerHTML += track.innerHTML; // two copies for seamless loop
  if (reduceMotion) return;
  const loop = gsap.to(track, { xPercent: -50, duration: 32, ease: 'none', repeat: -1 });
  // scroll speeds the marquee up, then it eases back. One tween per scroll update, and the next update
  // overwrites it together with its pending ease-back (no pile of delayed tweens while scrolling)
  const settle = () => gsap.to(loop, { timeScale: 1, duration: 1.2 });
  ScrollTrigger.create({
    trigger: track,
    start: 'top bottom',
    end: 'bottom top',
    onToggle: (self) => loop.paused(!self.isActive), // nothing to move while it is off screen
    onUpdate: (self) => {
      if (!self.isActive) return;
      const v = gsap.utils.clamp(-6, 6, self.getVelocity() / 300);
      gsap.to(loop, { timeScale: 1 + Math.abs(v), duration: 0.2, overwrite: true, onComplete: settle });
    },
  });
}

/* ───── missing asset fallback ───── */
function initAssets(root) {
  $$('[data-asset]', root).forEach((fig) => {
    const img = $('img', fig);
    const miss = () => fig.classList.add('is-missing');
    if (!img) return;
    if (img.complete && !img.naturalWidth) miss();
    img.addEventListener('error', miss);
  });
}

/* ───── ambient motion ───── */
function initAmbient(hero) {
  if (reduceMotion) return;
  const ambient = [
    gsap.to($('[data-ring-arc]', hero), { rotation: 360, svgOrigin: '50 50', duration: 18, ease: 'none', repeat: -1 }),
    gsap.to($('[data-ring-arc2]', hero), { rotation: -360, svgOrigin: '50 50', duration: 11, ease: 'none', repeat: -1 }),
    gsap.to('.hero__marks .cross', { rotation: 90, duration: 0.4, ease: 'power2.inOut', stagger: { each: 0.6, repeat: -1, repeatDelay: 4 } }),
  ];
  // endless SVG rotations repaint every frame: run them only while the hero is on screen
  ScrollTrigger.create({ trigger: hero, start: 'top bottom', end: 'bottom top', onToggle: (s) => ambient.forEach((t) => t.paused(!s.isActive)) });

  // pointer parallax
  if (finePointer) {
    const layers = $$('[data-parallax]', hero).map((el) => ({
      f: Number(el.dataset.parallax),
      x: gsap.quickTo(el, 'x', { duration: 1.2, ease: 'power3.out' }),
      y: gsap.quickTo(el, 'y', { duration: 1.2, ease: 'power3.out' }),
    }));
    hero.addEventListener('pointermove', (e) => {
      const nx = e.clientX / innerWidth - 0.5;
      const ny = e.clientY / innerHeight - 0.5;
      layers.forEach((l) => {
        l.x(nx * 28 * l.f);
        l.y(ny * 20 * l.f);
      });
    });
  }

  // scroll hint leaves as soon as the page moves (class drives its children, the intro owns its own opacity)
  ScrollTrigger.create({
    trigger: hero,
    start: 'top+=40 top',
    onToggle: (self) => hero.classList.toggle('is-scrolled', self.isActive || self.progress > 0),
  });

  // scroll-out: layered depth. Tweens target children/wrappers the boot intro does not touch, so the
  // two never fight over the same opacity / scale.
  // Far layers (grid, wordmark) drift down and lag, the arm sinks
  // slower than the page and leans in, copy peels off upward line by line, HUD panels slide out sideways.
  const out = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.6 } });
  out
    .to('.hero__grid', { yPercent: 30 }, 0)
    .to('.hero__word span', { yPercent: 55, scale: 1.12, opacity: 0 }, 0)
    .to('.hero__ring > *', { yPercent: 14, rotation: 50, scale: 1.4, opacity: 0 }, 0)
    .to('.hero__visual', { yPercent: 24, scale: 1.16, rotation: -5, transformOrigin: '70% 40%' }, 0)
    .to('.hero__visual .callout', { opacity: 0, y: -30, duration: 0.3, stagger: 0.08 }, 0)
    .to('.hero__content .hud-label', { y: -200 }, 0)
    .to('.hero__title', { y: -150 }, 0)
    .to('.hero__lead', { y: -90 }, 0)
    .to('.hero__ctas', { y: -40 }, 0)
    .to('.hero__content', { opacity: 0, duration: 0.7 }, 0)
    .to('.hero .telemetry', { x: 120, opacity: 0, duration: 0.6 }, 0)
    .to('.hero .countdown', { x: 120, opacity: 0, duration: 0.6 }, 0.08)
    .to(['.hero__side > *', '.hero__marks .cross'], { y: -60, opacity: 0, duration: 0.5 }, 0);
}

/* ───── intro after boot ───── */
function intro(hero) {
  if (reduceMotion) return;
  const title = $$('.hero__title .line > span', hero);
  const panels = $$('.telemetry, .countdown', hero);

  gsap.set(title, { yPercent: 110 });
  gsap.set('.hero__lead, .hero__ctas > *, .hero__side, .hero__scroll, .hero__marks', { opacity: 0 });
  gsap.set('.callout__line', { scale: 0 });
  gsap.set('.callout__dot, .callout__label', { opacity: 0 });
  gsap.set(panels, { clipPath: 'inset(0 0 100% 0)' });
  gsap.set('.hero__visual img', { opacity: 0, xPercent: 8, yPercent: -10, rotation: -4, filter: 'brightness(2.5) blur(14px)' });
  gsap.set('.hero__ring', { scale: 0.6, opacity: 0, rotation: -60 });
  gsap.set('.hero__word', { opacity: 0 });
  gsap.set('.ticker', { yPercent: 100 });
  gsap.set('[data-header] > *:not(.header__line)', { y: -30, opacity: 0 });
  gsap.set('.header__line', { scaleX: 0 });
  $('.hero__content .hud-label', hero).style.opacity = 0;

  document.addEventListener(
    'boot:reveal',
    () => {
      const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
      tl.to('.hero__ring', { scale: 1, opacity: 1, rotation: 0, duration: 1.8 }, 0)
        .to('.hero__word', { opacity: 1, duration: 0.1 }, 0.1)
        .add(() => {
          $$('.hero__word span', hero).forEach((s) =>
            gsap.fromTo(s, { scrambleText: '' }, { duration: 1.3, scrambleText: { text: 'NEXFORM', chars: GLYPHS, speed: 0.5 } })
          );
        }, 0.1)
        .to('.hero__visual img', { opacity: 1, xPercent: 0, yPercent: 0, rotation: 0, filter: 'brightness(1) blur(0px)', duration: 1.8, clearProps: 'filter' }, 0.1)
        .to('.header__line', { scaleX: 1, duration: 1.2, ease: 'expo.inOut' }, 0.2)
        .to('[data-header] > *:not(.header__line)', { y: 0, opacity: 1, duration: 0.9, stagger: 0.08 }, 0.35)
        .add(() => scrambleIn($('.hero__content .hud-label', hero)), 0.4)
        .to(title, { yPercent: 0, duration: 1.1, stagger: 0.12 }, 0.45)
        .add(() => glitchOnce($('[data-glitch]', hero), 500), 1.1)
        .to('.hero__lead', { opacity: 1, duration: 0.8 }, 0.9)
        .to('.hero__ctas > *', { opacity: 1, duration: 0.6, stagger: 0.1 }, 1)
        .to(panels, { clipPath: 'inset(0 0 0% 0)', duration: 0.9, ease: 'power4.inOut', stagger: 0.15 }, 0.7)
        .to('.hero__side, .hero__scroll, .hero__marks', { opacity: 1, duration: 0.6, stagger: 0.1 }, 1.1)
        .to('.callout__dot', { opacity: 1, duration: 0.05, repeat: 4, yoyo: true, ease: 'steps(1)', stagger: 0.3 }, 1.3)
        .to('.callout__line', { scale: 1, duration: 0.6, ease: 'power3.inOut', stagger: 0.3 }, 1.45)
        .to('.callout__label', { opacity: 1, duration: 0.05, repeat: 4, yoyo: true, ease: 'steps(1)', stagger: 0.3 }, 1.9)
        .to('.ticker', { yPercent: 0, duration: 0.9 }, 1);
    },
    { once: true }
  );
}

export function initHero() {
  const hero = $('[data-hero]');
  if (!hero) return;
  buildTicks(hero);
  initAssets(hero);
  intro(hero);
  initTelemetry(hero);
  initCountdown();
  initClock(hero);
  initTicker(hero);
  initAmbient(hero);
}
