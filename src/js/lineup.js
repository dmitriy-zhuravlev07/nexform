import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { $, $$, pad, reduceMotion, implantSrc, groupDigits } from './utils.js';
import { IMPLANTS, STAT_LABELS } from './data.js';

gsap.registerPlugin(ScrollTrigger);

const credits = (n) => groupDigits(n, ' ');

function statHTML(key, v) {
  return `
    <div class="card__stat card__stat--${key}">
      <dt>${STAT_LABELS[key]}</dt>
      <dd><span class="bar bar--seg" style="--v:${v}"></span><b class="mono">${Math.round(v * 100)}</b></dd>
    </div>`;
}

function cardHTML(imp, i, total) {
  const img = imp.cardImg || imp.img;
  return `
    <article class="card chamfer" data-id="${imp.id}">
      <div class="card__top mono">
        <span>${pad(i + 1)} / ${pad(total)}</span>
        <span class="card__sys">${imp.system}</span>
        <span class="card__mk">${imp.mk}</span>
      </div>
      <a class="card__media${imp.cardImg ? ' card__media--tall' : ''}" href="/implant/?id=${imp.id}" aria-label="${imp.name} spec sheet">
        <img ${implantSrc(img, '(max-width: 760px) 72vw, 340px')} alt="${imp.name}" loading="lazy" />
        <span class="card__scan" aria-hidden="true"></span>
        <span class="card__corners" aria-hidden="true"></span>
        <span class="card__code mono" aria-hidden="true">${imp.code}</span>
        <span class="card__slot mono" aria-hidden="true">${imp.slot}</span>
      </a>
      <div class="card__body">
        <h3 class="card__name">${imp.name}</h3>
        <p class="card__line">${imp.line}</p>
        <dl class="card__stats">
          ${Object.entries(imp.stats).map(([k, v]) => statHTML(k, v)).join('')}
        </dl>
      </div>
      <div class="card__foot">
        <span class="card__price"><b>${credits(imp.price)}</b><small class="mono">CR</small></span>
        <a class="card__link mono" href="/implant/?id=${imp.id}">Spec sheet <i aria-hidden="true">→</i></a>
      </div>
    </article>`;
}

export function initLineup() {
  const section = $('[data-lu]');
  if (!section) return;

  const viewport = $('[data-lu-viewport]', section);
  const track = $('[data-lu-track]', section);
  const endCard = $('[data-lu-end]', section);
  const idxEl = $('[data-lu-idx]', section);
  const barEl = $('[data-lu-bar]', section);

  endCard.insertAdjacentHTML('beforebegin', IMPLANTS.map((imp, i) => cardHTML(imp, i, IMPLANTS.length)).join(''));
  const cards = $$('.card', track);
  // scroll-snap was holding the end card (the only child before the insert) — snap back to the first card
  viewport.scrollLeft = 0;

  let lastIdx = -1;
  const setProgress = (p) => {
    barEl.style.transform = `scaleX(${gsap.utils.clamp(0, 1, p)})`;
    const idx = Math.min(cards.length - 1, Math.round(p * (cards.length - 1)));
    if (idx !== lastIdx) {
      lastIdx = idx;
      idxEl.textContent = pad(idx + 1);
    }
  };

  // card "boot": bars fill + quick flicker when the card enters the screen
  const reveal = (card) => {
    if (card.classList.contains('is-in')) return;
    card.classList.add('is-in');
    if (reduceMotion) return;
    gsap.fromTo(
      $('.card__media img', card),
      { opacity: 0, filter: 'brightness(3) blur(6px)' },
      { opacity: 1, filter: 'brightness(1) blur(0px)', duration: 0.7, ease: 'power2.out', clearProps: 'filter' }
    );
  };

  if (reduceMotion) {
    cards.forEach(reveal);
    setProgress(0);
    return;
  }

  const mm = gsap.matchMedia();

  // desktop: pin the section and turn vertical scroll into a horizontal track
  mm.add('(min-width: 901px) and (min-height: 641px)', () => {
    const dist = () => Math.max(0, track.scrollWidth - viewport.clientWidth);
    const skewTo = gsap.quickTo(track, 'skewX', { duration: 0.4, ease: 'power3.out' });
    let settle;

    // after the last card the section stays pinned a little longer before releasing
    const HOLD = 0.32; // share of the move, in timeline units
    const tween = gsap.timeline({
      scrollTrigger: {
        trigger: section,
        start: 'top top',
        end: () => `+=${dist() * 1.1 + innerHeight * 0.45}`,
        pin: true,
        scrub: 0.6,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          setProgress(self.progress * (1 + HOLD));
          // skew the track slightly with scroll velocity — feels like a reel being dragged
          const v = gsap.utils.clamp(-1, 1, self.getVelocity() / 4000);
          skewTo(self.progress * (1 + HOLD) >= 1 ? 0 : v * -4);
          clearTimeout(settle);
          settle = setTimeout(() => skewTo(0), 120);
        },
      },
    });
    tween.to(track, { x: () => -dist(), ease: 'none', duration: 1 }).to({}, { duration: HOLD });

    cards.forEach((card) => {
      ScrollTrigger.create({
        trigger: card,
        containerAnimation: tween,
        start: 'left 92%',
        onEnter: () => reveal(card),
      });
    });

    return () => {
      clearTimeout(settle);
      gsap.set(track, { clearProps: 'transform' });
    };
  });

  // mobile / short screens: native horizontal swipe with snap
  mm.add('(max-width: 900px), (max-height: 640px)', () => {
    const onScroll = () => {
      const max = viewport.scrollWidth - viewport.clientWidth;
      setProgress(max > 0 ? viewport.scrollLeft / max : 0);
    };
    viewport.addEventListener('scroll', onScroll, { passive: true });

    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && reveal(e.target)),
      { threshold: 0.35 } // implicit root: clipped by the scroller, so off-screen cards don't count
    );
    cards.forEach((c) => io.observe(c));
    onScroll();

    return () => {
      viewport.removeEventListener('scroll', onScroll);
      io.disconnect();
    };
  });

  setProgress(0);
}
