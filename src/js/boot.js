import { gsap } from 'gsap';
import { $, $$, rand, pad, reduceMotion, GLYPHS, session } from './utils.js';

const LOG = [
  ['> NXF-OS v7.7.2 // cold boot', 0],
  ['> checking chrome integrity ........ <b>OK</b>', 18],
  ['> calibrating synaptic bridge ...... <b>OK</b>', 39],
  ['> loading rejection suppressors .... <b>ARMED</b>', 61],
  ['> scanning subject ................. <em>UNREGISTERED</em>', 80],
  ['> handshake .......................... <b>OK</b>', 96],
];

export function runBoot() {
  return new Promise((resolve) => {
    const boot = $('#boot');
    const done = () => {
      boot?.remove();
      document.body.classList.remove('is-loading');
      resolve();
    };
    if (!boot) {
      // no boot screen (or it was skipped by a page transition): the hero still needs its cue
      done();
      document.dispatchEvent(new CustomEvent('boot:reveal'));
      return;
    }
    if (reduceMotion) return done();

    const pieces = $$('.piece', boot);
    const head = $('.head', boot);
    const arc = $('.boot__ring circle', boot);
    const pctEl = $('[data-boot-pct]', boot);
    const logEl = $('[data-boot-log]', boot);
    const statusEl = $('[data-boot-status]', boot);
    const logo = $('.boot__logo', boot);
    const slices = $$('.boot__slices i', boot);

    const counter = { v: 0 };
    let logged = 0;
    const onCount = () => {
      const v = Math.round(counter.v);
      pctEl.textContent = pad(v, 3);
      gsap.set(arc, { attr: { 'stroke-dasharray': `${v / 100} 1` } });
      while (logged < LOG.length && v >= LOG[logged][1]) {
        const line = document.createElement('div');
        line.innerHTML = LOG[logged][0];
        logEl.append(line);
        gsap.from(line, { opacity: 0, x: -8, duration: 0.25 });
        logged++;
      }
    };

    gsap.set(arc, { attr: { 'stroke-dasharray': '0 1' } });

    const tl = gsap.timeline();

    // logo shards fly in
    tl.from(pieces, {
      x: () => rand(-260, 260),
      y: () => rand(-220, 220),
      rotation: () => rand(-45, 45),
      opacity: 0,
      transformOrigin: '50% 50%',
      duration: 1.1,
      ease: 'expo.out',
      stagger: { each: 0.07, from: 'random' },
    })
      .from(head, { scale: 0, transformOrigin: '50% 50%', duration: 0.5, ease: 'back.out(3)' }, '-=0.35')
      // loading counter with stalls
      .to(counter, { v: 37, duration: 0.7, ease: 'power2.out', onUpdate: onCount }, 0.1)
      .to(counter, { v: 71, duration: 0.6, ease: 'power3.inOut', onUpdate: onCount }, '+=0.15')
      .to(counter, { v: 100, duration: 0.55, ease: 'power2.in', onUpdate: onCount }, '+=0.2')
      // established
      .to(statusEl, { duration: 0.6, scrambleText: { text: 'NEURAL LINK ESTABLISHED', chars: GLYPHS, speed: 1 } })
      // glitch flicker on the logo
      .to(logo, { x: 6, skewX: 8, duration: 0.05, ease: 'steps(1)' })
      .to(logo, { x: -4, skewX: -4, filter: 'url(#fx-rgb)', duration: 0.06, ease: 'steps(1)' })
      .to(logo, { x: 0, skewX: 0, filter: 'none', duration: 0.05, ease: 'steps(1)' })
      .to(head, { fill: '#fff', duration: 0.05, yoyo: true, repeat: 3, ease: 'steps(1)' }, '<')
      // exit
      .to([logEl, pctEl.parentElement, statusEl, '.boot__top', '[data-skip]', logo], { opacity: 0, duration: 0.25 }, '+=0.15')
      .to(
        slices,
        {
          xPercent: (i) => (i % 2 ? 101 : -101),
          duration: 0.7,
          ease: 'expo.inOut',
          stagger: { each: 0.04, from: 'center' },
        },
        '-=0.1'
      )
      .add(() => document.dispatchEvent(new CustomEvent('boot:reveal')), '-=0.45');

    if (session.get('nxf-booted')) tl.timeScale(1.8);
    session.set('nxf-booted', '1');

    const skip = () => tl.timeScale(7);
    // any other key must not disarm the skip; the listener goes away with the boot screen
    function onKey(e) {
      if (e.key === 'Enter' || e.key === 'Escape') skip();
    }
    $('[data-skip]', boot)?.addEventListener('click', skip);
    addEventListener('keydown', onKey);
    tl.eventCallback('onComplete', () => {
      removeEventListener('keydown', onKey);
      done();
    });
  });
}
