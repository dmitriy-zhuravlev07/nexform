import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { $, $$, pad, reduceMotion, GLYPHS } from './utils.js';

gsap.registerPlugin(ScrollTrigger);

// real durations of the three steps, seconds: 40 min, 90 min, 72 h
const DUR = [40 * 60, 90 * 60, 72 * 3600];
const FPS = 24;

const timecode = (p) => {
  p = gsap.utils.clamp(0, 0.99999, p);
  const seg = Math.floor(p * DUR.length);
  const local = p * DUR.length - seg;
  let s = DUR.slice(0, seg).reduce((a, b) => a + b, 0) + local * DUR[seg];
  const f = Math.floor((s % 1) * FPS);
  s = Math.floor(s);
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}:${pad(f)}`;
};

export function initProtocol() {
  const section = $('[data-pr]');
  if (!section) return;

  const stepsWrap = $('[data-pr-steps]', section);
  const steps = $$('.pr__step', stepsWrap);
  const shots = $$('.pr__shot', section);
  const layerEl = $('[data-pr-layer]', section);
  const tcEl = $('[data-pr-tc]', section);
  const head = $('[data-pr-head]', section);
  const flash = $('[data-pr-flash]', section);
  const segs = $$('.pr__tl-seg', section);

  let active = 0;
  const setActive = (i) => {
    if (i === active) return;
    const prev = shots[active];
    active = i;
    steps.forEach((s, k) => s.classList.toggle('is-active', k === i));
    shots.forEach((s, k) => s.classList.toggle('is-active', k === i));
    segs.forEach((s, k) => s.classList.toggle('is-on', k === i));

    const label = steps[i].dataset.layer;
    if (reduceMotion) {
      layerEl.textContent = label;
      return;
    }
    gsap.to(layerEl, { duration: 0.5, scrambleText: { text: label, chars: GLYPHS, speed: 1 } });

    // cut to the next shot: hard wipe + RGB-split flash, like scrubbing a braindance
    const next = shots[i];
    gsap.killTweensOf([next, prev, flash]);
    gsap.set(prev, { zIndex: 1 });
    gsap.fromTo(
      next,
      { zIndex: 2, clipPath: 'inset(0 0 100% 0)', filter: 'url(#fx-rgb) brightness(1.6)' },
      {
        clipPath: 'inset(0 0 0% 0)',
        filter: 'url(#fx-rgb) brightness(1)',
        duration: 0.55,
        ease: 'steps(6)',
        onComplete: () => gsap.set(next, { clearProps: 'filter,clipPath' }),
      }
    );
    gsap.fromTo(flash, { opacity: 0.9 }, { opacity: 0, duration: 0.4, ease: 'steps(4)' });
  };

  const setHead = (p) => {
    head.style.left = `${gsap.utils.clamp(0, 1, p) * 100}%`;
    tcEl.textContent = timecode(p);
  };

  steps.forEach((step, i) => {
    ScrollTrigger.create({
      trigger: step,
      start: 'top 58%',
      end: 'bottom 58%',
      onToggle: (self) => {
        if (!self.isActive) return;
        setActive(i);
        // checklist tiles complete for this step and everything before it
        steps.forEach((s, k) => s.classList.toggle('is-done', k <= i));
      },
    });
  });

  // The timeline has three equal segments but the steps differ in height, so the
  // playhead is mapped per step: it enters segment i exactly when step i turns active.
  let bounds = [];
  const measure = () => {
    bounds = steps.map((s) => {
      const r = s.getBoundingClientRect();
      return [r.top + scrollY, r.height];
    });
  };
  const headFromScroll = () => {
    const line = scrollY + innerHeight * 0.58;
    let i = bounds.findIndex(([top, h]) => line < top + h);
    if (i < 0) return 1;
    const [top, h] = bounds[i];
    return (i + gsap.utils.clamp(0, 1, (line - top) / h)) / steps.length;
  };

  // vertical rail follows the list itself; the editor playhead follows the steps
  ScrollTrigger.create({
    trigger: stepsWrap,
    start: 'top 58%',
    end: 'bottom 58%',
    onRefresh: measure,
    onUpdate: (self) => {
      setHead(headFromScroll());
      stepsWrap.style.setProperty('--p', self.progress.toFixed(4));
    },
  });

  // step content rises in
  if (!reduceMotion) {
    steps.forEach((step) => {
      const bits = $$('.pr__step-head > span, .pr__spec, .pr__step-text, .pr__check', step);
      gsap.from(bits, {
        y: 26,
        opacity: 0,
        duration: 0.8,
        ease: 'power3.out',
        stagger: 0.06,
        scrollTrigger: { trigger: step, start: 'top 78%', once: true },
      });
    });
  }

  measure();
  setHead(0);
}
