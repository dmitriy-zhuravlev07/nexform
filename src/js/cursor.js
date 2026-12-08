import { gsap } from 'gsap';
import { finePointer, pad, reduceMotion } from './utils.js';

/*
  Two-part cursor:
  - dot   : follows the pointer 1:1
  - frame : four thin corner brackets that trail the pointer; over a link/button
            they snap to the element's bounds ("target lock").
*/
const IDLE = 26; // idle frame size, px
const LOCK_PAD = 7; // gap between a locked element and the brackets

export function initCursor() {
  const root = document.querySelector('.cursor');
  if (!root || !finePointer) return;
  document.documentElement.classList.add('has-cursor');

  const dot = root.querySelector('.cursor__dot');
  const frame = root.querySelector('.cursor__frame');
  const meta = root.querySelector('[data-cursor-meta]');

  const dotX = gsap.quickSetter(dot, 'x', 'px');
  const dotY = gsap.quickSetter(dot, 'y', 'px');
  const fx = gsap.quickTo(frame, 'x', { duration: 0.32, ease: 'power3.out' });
  const fy = gsap.quickTo(frame, 'y', { duration: 0.32, ease: 'power3.out' });
  const fw = gsap.quickTo(frame, 'width', { duration: 0.32, ease: 'power3.out' });
  const fh = gsap.quickTo(frame, 'height', { duration: 0.32, ease: 'power3.out' });

  let mx = innerWidth / 2;
  let my = innerHeight / 2;
  let target = null;

  gsap.set(frame, { x: mx - IDLE / 2, y: my - IDLE / 2, width: IDLE, height: IDLE });
  gsap.set(root, { opacity: 0 });

  const place = () => {
    if (target && target.isConnected) {
      // an element can point the lock at a child (map pins are 0×0 anchors; the visible marker is inside)
      const r = (target.querySelector('[data-cursor-box]') || target).getBoundingClientRect();
      fx(r.left - LOCK_PAD);
      fy(r.top - LOCK_PAD);
      fw(r.width + LOCK_PAD * 2);
      fh(r.height + LOCK_PAD * 2);
    } else {
      fx(mx - IDLE / 2);
      fy(my - IDLE / 2);
      fw(IDLE);
      fh(IDLE);
    }
  };

  addEventListener(
    'pointermove',
    (e) => {
      mx = e.clientX;
      my = e.clientY;
      dotX(mx);
      dotY(my);
      meta.textContent = `${pad(mx, 4)}:${pad(my + scrollY, 4)}`;
      gsap.to(root, { opacity: 1, duration: 0.2, overwrite: 'auto' });
      place();
    },
    { passive: true }
  );
  addEventListener('scroll', place, { passive: true });

  const lockSel = 'a, button, label, summary';
  document.addEventListener('pointerover', (e) => {
    const el = e.target.closest(lockSel);
    if (el === target) return;
    target = el;
    root.classList.toggle('is-locked', !!el);
    place();
  });
  document.addEventListener('pointerout', (e) => {
    if (!target) return;
    const to = e.relatedTarget;
    if (to && target.contains(to)) return;
    target = to?.closest?.(lockSel) || null;
    root.classList.toggle('is-locked', !!target);
    place();
  });

  addEventListener('pointerdown', () => {
    root.classList.add('is-down');
    if (reduceMotion) return;
    const ping = document.createElement('i');
    ping.className = 'cursor__ping';
    gsap.set(ping, { x: mx, y: my });
    root.append(ping);
    gsap.fromTo(ping, { scale: 0.2, opacity: 0.9 }, { scale: 2.6, opacity: 0, duration: 0.5, ease: 'power2.out', onComplete: () => ping.remove() });
  });
  addEventListener('pointerup', () => root.classList.remove('is-down'));
  document.documentElement.addEventListener('pointerleave', () => gsap.to(root, { opacity: 0, duration: 0.2 }));

  // text fields: while the pointer is over one, the native I-beam takes over (CSS) and the custom
  // cursor hides. Keyed to hover, not focus — a focused field must not leave the page without a pointer.
  const textSel = 'input:not([type="checkbox"], [type="radio"], [type="submit"], [type="button"]), textarea, [contenteditable]';
  document.addEventListener('pointerover', (e) => root.classList.toggle('is-hidden', !!e.target.closest?.(textSel)));
}
