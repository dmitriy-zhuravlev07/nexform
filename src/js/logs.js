import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { $, $$, pad, reduceMotion, GLYPHS } from './utils.js';
import { LOGS } from './data.js';

gsap.registerPlugin(ScrollTrigger);

const AUTO = 9; // seconds per log while the section is on screen

/* ───── braindance-style pixel resolve: draw the image in big blocks, then sharpen ───── */
function pixelator(canvas) {
  const ctx = canvas.getContext('2d');
  const off = document.createElement('canvas');
  const octx = off.getContext('2d');
  let W = 0;
  let H = 0;

  const resize = () => {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio, 2);
    W = canvas.width = Math.round(r.width * dpr);
    H = canvas.height = Math.round(r.height * dpr);
  };

  // object-fit: cover, anchored a bit above centre (faces)
  const draw = (img, block) => {
    if (!W) resize();
    const sw = Math.max(1, Math.ceil(W / block));
    const sh = Math.max(1, Math.ceil(H / block));
    off.width = sw;
    off.height = sh;
    const ir = img.naturalWidth / img.naturalHeight;
    const cr = W / H;
    let sx = 0;
    let sy = 0;
    let sW = img.naturalWidth;
    let sH = img.naturalHeight;
    if (ir > cr) {
      sW = sH * cr;
      sx = (img.naturalWidth - sW) / 2;
    } else {
      sH = sW / cr;
      sy = (img.naturalHeight - sH) * 0.3;
    }
    octx.drawImage(img, sx, sy, sW, sH, 0, 0, sw, sh);
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(off, 0, 0, sw, sh, 0, 0, W, H);
  };

  return { draw, resize };
}

/* ───── fake voice waveform ───── */
function waveform(canvas) {
  const ctx = canvas.getContext('2d');
  const BARS = 64;
  const levels = new Array(BARS).fill(0);
  let t = 0;
  let energy = 1;
  let running = false;
  const color = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#e6ff2e';

  const frame = () => {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio, 2);
    if (canvas.width !== Math.round(r.width * dpr)) {
      canvas.width = Math.round(r.width * dpr);
      canvas.height = Math.round(r.height * dpr);
    }
    const w = canvas.width;
    const h = canvas.height;
    t += 0.06;
    ctx.clearRect(0, 0, w, h);
    const bw = w / BARS;
    for (let i = 0; i < BARS; i++) {
      // speech-ish: slow syllable envelope × fast jitter
      const env = Math.max(0, Math.sin(t * 1.3 + i * 0.18) * 0.5 + Math.sin(t * 0.47 + i * 0.05) * 0.5);
      const target = (0.08 + env * (0.4 + Math.random() * 0.6)) * energy;
      levels[i] += (target - levels[i]) * 0.35;
      const bh = Math.max(dpr, levels[i] * h);
      ctx.fillStyle = i / BARS < energy ? color : 'rgba(255,255,255,0.15)';
      ctx.globalAlpha = 0.35 + levels[i] * 0.65;
      ctx.fillRect(i * bw + 1, (h - bh) / 2, Math.max(1, bw - 2 * dpr), bh);
    }
    ctx.globalAlpha = 1;
  };

  return {
    start() {
      if (running) return;
      running = true;
      gsap.ticker.add(frame);
    },
    stop() {
      running = false;
      gsap.ticker.remove(frame);
    },
    burst() {
      const o = { e: 0 };
      gsap.to(o, { e: 1, duration: 0.8, ease: 'power2.out', onUpdate: () => (energy = o.e) });
    },
    still() {
      energy = 0.6;
      frame();
    },
  };
}

export function initLogs() {
  const section = $('[data-lg]');
  if (!section) return;

  const frames = $('[data-lg-frames]', section);
  const list = $('[data-lg-list]', section);
  const panel = $('[data-lg-panel]', section);
  const canvas = $('[data-lg-pixels]', section);
  const f = (k) => $(`[data-lg-${k}]`, section);
  const out = {
    id: f('id'), channel: f('channel'), sync: f('sync'), district: f('district'), implant: f('implant'),
    day: f('day'), quote: f('quote'), handle: f('handle'), role: f('role'),
    syncStat: f('sync-stat'), verdict: f('verdict'),
  };

  // reserve the height of the longest quote at the current width (fixed height: the decode never shifts the stats)
  const fitQuote = () => {
    const probe = out.quote.cloneNode();
    probe.removeAttribute('data-lg-quote');
    probe.style.cssText = `position:absolute;visibility:hidden;left:0;top:0;width:${out.quote.clientWidth}px;height:auto;min-height:0`;
    out.quote.parentElement.append(probe);
    let max = 0;
    LOGS.forEach((l) => {
      probe.textContent = `“${l.quote}”`;
      max = Math.max(max, probe.offsetHeight);
    });
    probe.remove();
    out.quote.style.height = `${max}px`;
  };
  let fitT;
  addEventListener('resize', () => {
    clearTimeout(fitT);
    fitT = setTimeout(fitQuote, 150);
  });
  document.fonts?.ready.then(fitQuote);

  /* build frames + tabs */
  frames.innerHTML = LOGS.map(
    (l, i) => `<img class="lg__frame${i === 0 ? ' is-active' : ''}" src="${l.img}" width="900" height="1125" alt="${l.handle}, ${l.role.toLowerCase()} with ${l.implant}" loading="lazy" />`
  ).join('');
  list.innerHTML = LOGS.map(
    (l, i) => `
      <button class="lg__tab${i === 0 ? ' is-active' : ''}" type="button" role="tab" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" data-i="${i}">
        <span class="lg__tab-idx mono">${pad(i + 1)}</span>
        <span class="lg__tab-name">${l.handle}</span>
        <span class="lg__tab-meta mono">${l.id} // ${l.duration}</span>
        <span class="lg__tab-bar" aria-hidden="true"><i></i></span>
      </button>`
  ).join('');
  const imgs = $$('.lg__frame', frames);
  const tabs = $$('.lg__tab', list);

  const px = pixelator(canvas);
  const wave = waveform($('[data-lg-wave]', section));
  new ResizeObserver(() => px.resize()).observe(canvas);

  let active = 0;
  let resolveTween = null;
  let timer = null;
  let inView = false;
  let hovering = false;

  const fill = (l, animate) => {
    out.id.textContent = l.id;
    out.channel.textContent = l.channel;
    out.sync.textContent = l.sync.toFixed(1);
    out.district.textContent = l.district;
    out.implant.textContent = l.implant;
    out.day.textContent = pad(l.day, 3);
    out.syncStat.textContent = l.sync.toFixed(1);
    out.verdict.textContent = l.verdict;
    out.role.textContent = l.role;
    if (!animate) {
      out.quote.textContent = `“${l.quote}”`;
      out.handle.textContent = l.handle;
      return;
    }
    gsap.to(out.quote, { duration: 1.1, scrambleText: { text: `“${l.quote}”`, chars: GLYPHS, speed: 2, revealDelay: 0.1 }, overwrite: true });
    gsap.to(out.handle, { duration: 0.6, scrambleText: { text: l.handle, chars: GLYPHS, speed: 1 }, overwrite: true });
    gsap.fromTo($$('.lg__meta b, .lg__stats dd', section), { opacity: 0 }, { opacity: 1, duration: 0.3, stagger: 0.08, ease: 'steps(3)' });
  };

  const runTimer = () => {
    timer?.kill();
    const bar = $('.lg__tab-bar i', tabs[active]);
    gsap.set($$('.lg__tab-bar i', list), { scaleX: 0 });
    if (reduceMotion) return;
    timer = gsap.fromTo(bar, { scaleX: 0 }, {
      scaleX: 1,
      duration: AUTO,
      ease: 'none',
      paused: !inView || hovering,
      onComplete: () => show((active + 1) % LOGS.length),
    });
  };

  const show = async (i) => {
    if (i === active) return;
    const prev = active;
    active = i;
    tabs.forEach((t, k) => {
      t.classList.toggle('is-active', k === i);
      t.setAttribute('aria-selected', k === i);
      t.tabIndex = k === i ? 0 : -1;
    });
    fill(LOGS[i], !reduceMotion);
    runTimer();
    // phones: the tab row scrolls sideways; keep the active tab in it (never scroll the page)
    if (list.scrollWidth > list.clientWidth + 2) {
      list.scrollTo({ left: tabs[i].offsetLeft - tabs[0].offsetLeft, behavior: reduceMotion ? 'auto' : 'smooth' });
    }

    const img = imgs[i];
    if (reduceMotion) {
      imgs.forEach((im, k) => im.classList.toggle('is-active', k === i));
      return;
    }
    wave.burst();
    try {
      img.loading = 'eager';
      await img.decode();
    } catch (e) { /* draw whatever we have */ }
    if (active !== i) return; // user clicked again meanwhile

    // pixel resolve over the old frame, then hand over to the sharp <img>
    const st = { b: 64 };
    canvas.classList.add('is-on');
    imgs[prev].classList.add('is-leaving');
    resolveTween?.kill(); // a quick second click must not leave two resolves fighting over the canvas
    resolveTween = gsap.to(st, {
      b: 1,
      duration: 0.9,
      ease: 'steps(9)',
      onUpdate: () => px.draw(img, Math.max(1, st.b)),
      onComplete: () => {
        imgs.forEach((im, k) => {
          im.classList.toggle('is-active', k === i);
          im.classList.remove('is-leaving');
        });
        canvas.classList.remove('is-on');
      },
    });
  };

  tabs.forEach((t) => t.addEventListener('click', () => show(Number(t.dataset.i))));
  list.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const dir = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1;
    const n = (active + dir + LOGS.length) % LOGS.length;
    tabs[n].focus();
    show(n);
  });

  // swipe the photo to flip through logs (touch)
  const viewer = $('[data-lg-viewer]', section);
  let sx = null;
  let sy = 0;
  viewer.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return;
    sx = e.clientX;
    sy = e.clientY;
  });
  viewer.addEventListener('pointerup', (e) => {
    if (sx === null) return;
    const dx = e.clientX - sx;
    const dy = e.clientY - sy;
    sx = null;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
    show((active + (dx < 0 ? 1 : -1) + LOGS.length) % LOGS.length);
  });
  viewer.addEventListener('pointercancel', () => (sx = null));

  // pause auto-advance while the user is reading / pointing at it
  panel.addEventListener('pointerenter', () => { hovering = true; timer?.pause(); });
  panel.addEventListener('pointerleave', () => { hovering = false; if (inView) timer?.resume(); });
  // same while keyboard focus is anywhere in the section, tabs included (WCAG 2.2.2)
  section.addEventListener('focusin', () => { hovering = true; timer?.pause(); });
  section.addEventListener('focusout', (e) => {
    if (section.contains(e.relatedTarget)) return;
    hovering = false;
    if (inView) timer?.resume();
  });

  fill(LOGS[0], false);

  if (reduceMotion) {
    wave.still();
    return;
  }

  ScrollTrigger.create({
    trigger: section,
    start: 'top 65%',
    end: 'bottom 20%',
    onToggle: (self) => {
      inView = self.isActive;
      if (inView) {
        wave.start();
        if (!hovering) timer?.resume();
      } else {
        wave.stop();
        timer?.pause();
      }
    },
    onEnter: () => {
      gsap.to(out.quote, { duration: 1.4, scrambleText: { text: out.quote.textContent, chars: GLYPHS, speed: 2, revealDelay: 0.2 } });
      wave.burst();
    },
  });
  runTimer();
}
