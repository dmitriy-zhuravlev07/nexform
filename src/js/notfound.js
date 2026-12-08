import { gsap } from 'gsap';
import { $, rand, reduceMotion, startClock, hms } from './utils.js';

/* 404 // SIGNAL LOST: dial log, glitch bursts on the dead digits, a tear rolling through them */
export function initNotFound() {
  const root = $('[data-nf]');
  if (!root) return;

  let path = location.pathname;
  try {
    path = decodeURIComponent(path);
  } catch { /* malformed escape like %zz: show the path as typed */ }
  const short = path.length > 28 ? `${path.slice(0, 26)}…` : path;
  $('[data-nf-path]', root).textContent = short;

  startClock($('[data-nf-clock]', root), hms);

  // dial log: each line lands with its verdict
  const LINES = [
    [`> dial ${short}`, 'No carrier'],
    ['> retry 1/2', 'Timeout'],
    ['> retry 2/2', 'Timeout'],
    ['> reroute to nearest node', 'Ready', true],
  ];
  const log = $('[data-nf-log]', root);
  const row = ([text, verdict, ok]) => {
    // text nodes only: the line carries the requested path, which is user input
    const el = document.createElement('div');
    const b = document.createElement('b');
    if (ok) b.className = 'ok';
    b.textContent = verdict.toUpperCase();
    el.append(`${text} ${'.'.repeat(Math.max(3, 30 - text.length))} `, b);
    log.append(el);
    return el;
  };
  if (reduceMotion) {
    LINES.forEach(row);
    return;
  }
  LINES.forEach((l, i) => {
    gsap.delayedCall(0.6 + i * 0.55, () => gsap.from(row(l), { opacity: 0, x: -10, duration: 0.3, ease: 'power2.out' }));
  });

  // intro
  gsap.from('.nf__body > *:not(.nf__log)', { opacity: 0, y: 24, duration: 0.8, ease: 'power3.out', stagger: 0.07, delay: 0.15 });
  gsap.from('.nf__code', { opacity: 0, scale: 1.04, duration: 1.4, ease: 'power2.out' });

  // glitch bursts + tear
  const digits = $('[data-nf-digits]', root);
  const tear = $('[data-nf-tear]', root);
  const burst = () => {
    digits.classList.add('is-glitching');
    gsap.to(digits, { x: rand(-14, 14), skewX: rand(-6, 6), duration: 0.06, ease: 'steps(1)', yoyo: true, repeat: 3 });
    gsap.fromTo(
      tear,
      { top: `${rand(10, 30)}%`, opacity: 0.9 },
      { top: `${rand(60, 90)}%`, opacity: 0, duration: 0.45, ease: 'power2.in' }
    );
    gsap.delayedCall(rand(0.2, 0.4), () => {
      digits.classList.remove('is-glitching');
      gsap.set(digits, { x: 0, skewX: 0 });
    });
    gsap.delayedCall(rand(1.6, 3.8), burst);
  };
  gsap.delayedCall(1.2, burst);
}
