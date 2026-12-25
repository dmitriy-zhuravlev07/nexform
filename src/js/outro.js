// Last part of the landing: fine-print tapes, reserve form, footer.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { $, $$, pad, rand, reduceMotion, GLYPHS, groupDigits, startClock, hms } from './utils.js';
import { IMPLANTS } from './data.js';
import { lenis } from './scroll.js';

gsap.registerPlugin(ScrollTrigger);

const thin = (n) => groupDigits(n, ' ');

/* ───── fine print: hazard tapes + cards ───── */
function initFinePrint() {
  const tapes = {
    a: 'Warning // read before you chrome',
    b: 'Side effects may include // side effects',
  };
  $$('.fp__tape').forEach((tape) => {
    const text = tape.classList.contains('fp__tape--a') ? tapes.a : tapes.b;
    const unit = `<span>${text}<i></i></span>`;
    // two identical halves → seamless -50% loop
    $('.fp__tape-track', tape).innerHTML = unit.repeat(8) + unit.repeat(8);
  });

  if (reduceMotion) return;
  gsap.from('.fp__tape--a', {
    xPercent: -12,
    scrollTrigger: { trigger: '.fp', start: 'top bottom', end: 'top 30%', scrub: 0.6 },
  });
  gsap.from('.fp__tape--b', {
    xPercent: 12,
    scrollTrigger: { trigger: '.fp', start: 'top bottom', end: 'top 30%', scrub: 0.6 },
  });
  gsap.from('.warn', {
    y: 40,
    opacity: 0,
    duration: 0.8,
    ease: 'power3.out',
    stagger: { each: 0.07, grid: 'auto', from: 'start' },
    clearProps: 'transform', // GSAP also pins translate inline, which would block the hover lift
    scrollTrigger: { trigger: '.fp__grid', start: 'top 80%', once: true },
  });
}

/* ───── reserve form (no backend — it fakes an uplink) ───── */
function initReserve() {
  const form = $('[data-rs-form]');
  if (!form) return;

  const chips = $('[data-rs-chips]', form);
  chips.innerHTML = IMPLANTS.map(
    (imp) => `<label class="chip"><input type="checkbox" name="chrome" value="${imp.id}" /><span>${imp.name}</span></label>`
  ).join('');

  const countEl = $('[data-rs-count]');
  let count = 9412;
  // the queue keeps moving while the page is open
  const bump = () => {
    count += Math.random() < 0.6 ? 1 : 2;
    countEl.textContent = thin(count);
    setTimeout(bump, rand(2500, 7000));
  };
  setTimeout(bump, 4000);

  const submit = $('.rs__submit', form);
  const label = $('.btn__label', submit);
  const progress = $('[data-rs-progress]', form);
  const done = $('[data-rs-done]', form);
  const fields = {
    handle: $('[data-field="handle"]', form),
    email: $('[data-field="email"]', form),
    consent: $('[data-field="consent"]', form),
  };

  const setError = (key, msg) => {
    const f = fields[key];
    f.classList.toggle('is-error', !!msg);
    $('input', f)?.setAttribute('aria-invalid', String(!!msg));
    $('[data-err]', f).textContent = msg ? `/// ${msg}` : '';
  };
  // clear an error as soon as the field is touched again
  form.addEventListener('input', (e) => {
    const f = e.target.closest('[data-field]');
    if (f && fields[f.dataset.field]) setError(f.dataset.field, '');
  });

  const validate = () => {
    const d = new FormData(form);
    const handle = String(d.get('handle') || '').trim();
    const email = String(d.get('email') || '').trim();
    let ok = true;
    if (!handle) { setError('handle', 'Handle required — the street needs a name'); ok = false; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { setError('email', 'Address unreadable. Check the format'); ok = false; }
    if (!d.get('consent')) { setError('consent', 'Consent required. Yes, really'); ok = false; }
    return ok ? { handle } : null;
  };

  const setLabel = (text) => {
    if (reduceMotion) label.textContent = text;
    else gsap.to(label, { duration: 0.5, scrambleText: { text, chars: GLYPHS, speed: 1.2 }, overwrite: true });
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = validate();
    if (!data) {
      form.classList.remove('is-shake');
      void form.offsetWidth;
      form.classList.add('is-shake');
      $('.is-error input', form)?.focus();
      return;
    }

    submit.disabled = true;
    setLabel('Transmitting…');
    gsap.fromTo(progress, { scaleX: 0 }, {
      scaleX: 1,
      duration: reduceMotion ? 0.01 : 1.8,
      ease: 'steps(12)',
      onComplete: () => {
        count += 1;
        countEl.textContent = thin(count);
        $('[data-rs-handle]', done).textContent = data.handle;
        $('[data-rs-queue]', done).textContent = `#${pad(count, 5)}`;
        $('[data-rs-ticket]', done).textContent = `NXF-${Math.random().toString(36).slice(2, 6).toUpperCase()}-${pad(rand(0, 99))}`;
        done.hidden = false;
        if (!reduceMotion) {
          gsap.fromTo(done, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 0.6, ease: 'steps(8)', clearProps: 'clipPath' });
          gsap.from($$('.hud-label, .rs__done-title, .rs__done-text, .rs__ticket, [data-rs-reset]', done), {
            y: 16, opacity: 0, duration: 0.6, stagger: 0.07, delay: 0.3, ease: 'power3.out',
          });
        }
        $('[data-rs-reset]', done).focus({ preventScroll: true });
      },
    });
  });

  $('[data-rs-reset]', done).addEventListener('click', () => {
    form.reset();
    done.hidden = true;
    submit.disabled = false;
    gsap.set(progress, { scaleX: 0 });
    label.textContent = 'Transmit request';
    $('input[name="handle"]', form).focus({ preventScroll: true });
  });
}

/* ───── footer: clock, back to top ───── */
export function initFooter() {
  const ft = $('[data-ft]');
  if (!ft) return;

  startClock($('[data-ft-clock]', ft), (d) => `LOCAL ${hms(d)} // 2086`);

  $('[data-ft-up]', ft).addEventListener('click', () => {
    if (lenis) lenis.scrollTo(0, { duration: 2.2 });
    else window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  });

}

export function initOutro() {
  initFinePrint();
  initReserve();
}
