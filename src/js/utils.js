export const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export const rand = (min, max) => Math.random() * (max - min) + min;
export const pad = (n, len = 2) => String(Math.floor(n)).padStart(len, '0');

// implant renders ship as 1000px + 480px copies; the browser picks by layout width and pixel density
export const implantSrc = (src, sizes) =>
  /\/implant-[^/]+\.webp$/.test(src)
    ? `src="${src}" srcset="${src.replace(/\.webp$/, '-480.webp')} 480w, ${src} 1000w" sizes="${sizes}"`
    : `src="${src}"`;

// 12345 → "12 345"; some blocks use a narrow no-break space (U+202F) as the separator
export const groupDigits = (n, sep = ' ') => Math.round(n).toLocaleString('en-US').replace(/,/g, sep);

// minutes → "40 min" / "1.5 h" / "3 d"
export const fmtMin = (m) => (m < 60 ? `${m} min` : m < 24 * 60 ? `${+(m / 60).toFixed(1)} h` : `${+(m / 1440).toFixed(1)} d`);

// how each implant spec is printed (vault inspector, compare table, spec sheet)
export const SPEC_FMT = {
  install: (m) => (m < 60 ? `${m} min` : `${+(m / 60).toFixed(1)} h`),
  weight: (kg) => (kg < 1 ? `${Math.round(kg * 1000)} g` : `${kg} kg`),
  draw: (w) => `${w} W`,
  warranty: (mo) => `${mo} mo`,
};

// writes format(new Date()) into el now and every second after
export function startClock(el, format) {
  if (!el) return;
  const tick = () => (el.textContent = format(new Date()));
  tick();
  setInterval(tick, 1000);
}
export const hms = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;

export const GLYPHS = '▓▒░/\\|_-+#<>01X';

// Web Storage throws when site data is blocked: every access goes through these, and the
// feature that wanted it simply runs without memory instead of taking the page down
const storage = (area) => ({
  get(key) {
    try { return window[area].getItem(key); } catch { return null; }
  },
  set(key, value) {
    try { window[area].setItem(key, value); } catch { /* blocked: nothing to remember */ }
  },
  remove(key) {
    try { window[area].removeItem(key); } catch { /* blocked: nothing to forget */ }
  },
});
export const session = storage('sessionStorage');
export const local = storage('localStorage');
