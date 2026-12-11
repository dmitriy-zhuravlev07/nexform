import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { reduceMotion } from './utils.js';

gsap.registerPlugin(ScrollTrigger);
// phones: the address bar showing / hiding is a resize; re-measuring every trigger then makes scroll stutter
ScrollTrigger.config({ ignoreMobileResize: true });

export let lenis = null;

export function initScroll() {
  // the boot screen + hero intro assume we start at the top
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  if (!location.hash) window.scrollTo(0, 0);
  if (reduceMotion) return null;
  lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 0.9 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);

  // in-page anchors
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href*="#"]');
    if (!a || a.pathname !== location.pathname || a.hash.length < 2) return;
    const el = document.getElementById(decodeURIComponent(a.hash.slice(1)));
    if (!el) return;
    e.preventDefault();
    // pages with a sticky bar under the header (support on phones) ask for extra room via --anchor-extra
    const extra = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--anchor-extra')) || 0;
    lenis.scrollTo(el, { offset: -40 - extra, duration: 1.4 });
  });
  return lenis;
}
