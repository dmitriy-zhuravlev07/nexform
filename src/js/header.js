import { gsap } from 'gsap';
import { $, $$, pad, reduceMotion } from './utils.js';
import { lenis } from './scroll.js';

/*
  Header behaviour shared by every page:
  - a frosted plate fades in once the page scrolls, so the bar never melts into the content
  - Q / E (keys or the buttons beside the nav) step to the previous / next main page
  - under 960px the nav folds into a full-screen menu behind a burger button
*/
const MORE = [
  ['/support/', 'Support'],
  ['/line/', 'Encrypted line'],
  ['/logs/', 'Street logs'],
  ['/lab/#archive', 'The archive'],
];

function initMenu(header, links) {
  const right = $('.header__right', header);
  if (!right) return;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'burger';
  btn.setAttribute('aria-label', 'Open menu');
  btn.setAttribute('aria-expanded', 'false');
  btn.setAttribute('aria-controls', 'mnav');
  btn.innerHTML = '<i></i><i></i><i></i>';
  right.append(btn);

  const here = location.pathname;
  const panel = document.createElement('div');
  panel.className = 'mnav';
  panel.id = 'mnav';
  panel.inert = true;
  panel.innerHTML = `
    <nav class="mnav__inner" aria-label="Menu">
      <p class="mnav__label mono">Navigate // NXF-OS</p>
      <ul class="mnav__main">
        ${links
          .map((a, i) => {
            const on = a.classList.contains('is-active');
            return `<li><a href="${a.getAttribute('href')}"${on ? ' class="is-active" aria-current="page"' : ''}><span class="mono">${pad(i + 1)}</span>${a.textContent.trim()}</a></li>`;
          })
          .join('')}
      </ul>
      <ul class="mnav__more mono">
        ${MORE.map(([href, label]) => `<li><a href="${href}"${href === here ? ' class="is-active"' : ''}>${label}</a></li>`).join('')}
      </ul>
      <a class="btn btn--primary chamfer mnav__cta" href="/#reserve"><span class="btn__label">Reserve your chrome</span></a>
      <p class="mnav__foot mono"><span class="status">Link online</span><span>Obsidian Bay // <b data-mnav-clock>00:00</b></span></p>
    </nav>`;
  header.after(panel);

  const clock = $('[data-mnav-clock]', panel);
  let open = false;
  let tl;
  const set = (v) => {
    if (v === open) return;
    open = v;
    btn.classList.toggle('is-open', v);
    btn.setAttribute('aria-expanded', String(v));
    btn.setAttribute('aria-label', v ? 'Close menu' : 'Open menu');
    document.documentElement.classList.toggle('menu-open', v);
    panel.inert = !v;
    // the open menu is the only thing keyboard focus can reach; closing hands focus back to the burger
    $$('main, footer').forEach((el) => (el.inert = v));
    if (v) $('a', panel)?.focus({ preventScroll: true });
    else if (panel.contains(document.activeElement)) btn.focus({ preventScroll: true });
    if (v) {
      const d = new Date();
      clock.textContent = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
      lenis?.stop();
    } else lenis?.start();
    tl?.kill();
    if (reduceMotion) {
      panel.classList.toggle('is-open', v);
      return;
    }
    if (v) {
      panel.classList.add('is-open');
      tl = gsap
        .timeline()
        .fromTo(panel, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 0.55, ease: 'expo.inOut' })
        .fromTo(
          $$('.mnav__main li, .mnav__more li, .mnav__cta, .mnav__foot', panel),
          { y: 18, opacity: 0 },
          // fromTo, not from: reopening mid-close must not take the half-faded state as the end value
          { y: 0, opacity: 1, duration: 0.45, ease: 'power3.out', stagger: 0.04 },
          0.2
        );
    } else {
      tl = gsap.timeline({ onComplete: () => panel.classList.remove('is-open') }).to(panel, { clipPath: 'inset(0 0 100% 0)', duration: 0.4, ease: 'expo.in' });
    }
  };
  btn.addEventListener('click', () => set(!open));
  addEventListener('keydown', (e) => e.key === 'Escape' && set(false));
  matchMedia('(min-width: 961px)').addEventListener('change', (e) => e.matches && set(false));
  // a same-page anchor (e.g. Reserve on home) closes the menu so the scroll is visible
  panel.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (a && new URL(a.href).pathname === location.pathname) set(false);
  });
  addEventListener('pageshow', () => set(false));
}
export function initHeader() {
  const header = $('[data-header]');
  if (!header) return;

  const solid = () => header.classList.toggle('is-solid', scrollY > 8);
  solid();
  addEventListener('scroll', solid, { passive: true });

  const links = $$('.nav .nav__link', header);
  if (!links.length) return;
  initMenu(header, links);
  const here = links.findIndex((a) => a.classList.contains('is-active'));
  const step = (d) => {
    // off the main loop (support, line, logs, 404): E starts at the first page, Q at the last
    const n = here < 0 ? (d > 0 ? 0 : links.length - 1) : (here + d + links.length) % links.length;
    links[n].click(); // a real link click, so the page transition picks it up
  };

  $$('[data-nav-step]', header).forEach((b) => b.addEventListener('click', () => step(Number(b.dataset.navStep))));
  addEventListener('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.closest?.('input, textarea, select, [contenteditable]')) return;
    if (document.body.classList.contains('is-loading')) return;
    // physical keys, so it works on any keyboard layout
    if (e.code === 'KeyQ') step(-1);
    else if (e.code === 'KeyE') step(1);
  });
}
