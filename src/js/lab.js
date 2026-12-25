// Lab: /lab/ — archive files, company timeline, the rippers.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { $, $$, pad, reduceMotion, GLYPHS, groupDigits, startClock, hms } from './utils.js';

gsap.registerPlugin(ScrollTrigger);

// [[redacted]] in body text renders as a black bar
const ARCHIVE = [
  {
    id: '001',
    att: { img: '/assets/img/archive-001.webp', fb: '/assets/img/lab-corridor.webp', cap: 'Room B, the day we got the keys', kind: 'Photo' },
    pages: 2,
    date: '2079.03.11',
    level: 'open',
    title: 'Lease: Sublevel 04',
    tag: 'Founding',
    body: [
      'Ten-year lease on the decommissioned Obsidian Bay city morgue, four floors below Harbor Street. Cold rooms, steel tables, its own power line and no windows to explain.',
      'Signed by M. Vale and I. Varga. Paid in cash, three months ahead. The landlord asked what we planned to keep in the drawers. Answer on file: "Customers. Living ones."',
    ],
    sign: 'M. Vale // I. Varga',
  },
  {
    id: '014',
    att: { img: '/assets/img/archive-014.webp', fb: '/assets/img/implant-helix.webp', cap: 'HX-0 on the bench, night before', kind: 'Bench shot' },
    pages: 4,
    date: '2080.07.02',
    level: 'restricted',
    title: 'Patient zero',
    tag: 'HELIX prototype',
    body: [
      'Subject: T. Reyes, 34, dock loader. Right arm lost to a cargo crane at Pier 9. Declined by three corporate clinics on the grounds of [[insufficient credit history]].',
      'Prototype HX-0 fused in 6 h 40 min. Grip test day 3: 1.1 kN. Day 9: subject crushed a coffee mug, apologised, asked for a job. Hired.',
    ],
    sign: 'Op. log // chair 01',
  },
  {
    id: '027',
    att: { img: '/assets/img/archive-027.webp', fb: '/assets/img/implant-stride.webp', cap: 'Intake bin 03, recalled relays', kind: 'Evidence' },
    pages: 3,
    date: '2081.11.19',
    level: 'open',
    title: 'The Kessler recall',
    tag: 'Public notice',
    body: [
      'Kessler Dynamics recalled 31 000 spinal relays after a firmware patch froze wearers mid-step. Kessler offered removal. Nothing in its place.',
      'NEXFORM rebuilt 312 of them for the cost of parts. Queue went around the block twice. This is the week the street learned our name.',
    ],
    sign: 'Press desk',
  },
  {
    id: '043',
    att: { img: '/assets/img/archive-043.webp', fb: '/assets/img/lab-03.webp', cap: 'Rule five, chair 02', kind: 'Photo' },
    pages: 1,
    date: '2083.01.05',
    level: 'open',
    title: 'The ripper code',
    tag: 'Internal policy',
    body: [
      'One: nobody leaves the chair worse than they came in. Two: no install without a scan. Three: no firmware we cannot read line by line.',
      'Four: we do not remove chrome for collectors, corps or cops. Five: if you are not sure, you put the scalpel down and call someone who is.',
    ],
    sign: 'All staff // countersigned',
  },
  {
    id: '058',
    att: { img: '/assets/img/archive-058.webp', fb: '/assets/img/lab-02.webp', cap: '[[Photo withheld]]', kind: 'Evidence' },
    pages: 7,
    date: '2084.09.23',
    level: 'redacted',
    title: 'Incident: the flood',
    tag: 'Incident report',
    body: [
      'At 03:12 the harbor pumps failed and Sublevel 04 took 40 cm of seawater. All chairs were evacuated within [[nine minutes]]. One patient was mid-install.',
      'The install was completed by flashlight on a [[table in the stairwell]]. The patient later described the experience as "honestly, kind of a vibe". Root cause: [[classified at the request of the harbor authority]].',
    ],
    sign: 'Safety officer // [[name withheld]]',
  },
  {
    id: '071',
    att: { img: '/assets/img/archive-071.webp', fb: '/assets/img/implant-synapse.webp', cap: 'First crates, sealed for the drop', kind: 'Bench shot' },
    pages: 12,
    date: '2086.02.14',
    level: 'restricted',
    title: 'Drop_01 greenlight',
    tag: 'Board memo',
    body: [
      'Six lines, three tiers, 12 516 units. Every unit bench-tested and serialised. Launch date locked: 06.06.2086.',
      'Margin target: [[redacted]]. Note from the founder: "If it is not good enough for my own skull, it is not going in the drop."',
    ],
    sign: 'Board of three',
  },
];

const EVENTS = [
  { year: 2071, title: 'The clinics go dark', text: 'Obsidian Bay sells its public hospitals. Anyone without corporate cover is left with street rippers and luck.', tag: 'City' },
  { year: 2074, title: 'Vale walks out', text: 'Dr. Mara Vale quits Halcyon Medical after the Pale Ward trials. Takes her notes, leaves the badge on the desk.', tag: 'People' },
  { year: 2079, title: 'The morgue', text: 'NEXFORM opens in a decommissioned morgue, Sublevel 04. One chair, two founders, a lot of bleach.', tag: 'Company' },
  { year: 2080, title: 'Patient zero', text: 'The first HELIX prototype goes on a dock loader nobody else would touch. He still works here.', tag: 'Product' },
  { year: 2082, title: 'License #0001', text: 'The city grants its first legal street-clinic license. Framed above chair 01, slightly crooked.', tag: 'Legal' },
  { year: 2084, title: '1 000 installs', text: 'Four bays, twelve rippers, a waiting list that wraps around Harbor Street. Rejection rate: 0.4%.', tag: 'Milestone' },
  { year: 2086, title: 'Drop_01', text: 'Six lines of chrome, three tiers each, 12 516 units. The first NEXFORM you can reserve instead of beg for.', tag: 'Launch' },
];

const TEAM = [
  {
    img: '/assets/img/ripper-01.webp',
    name: 'Dr. Mara Vale',
    role: 'Founder // chief ripper',
    line: 'SYNAPSE',
    stats: [['Installs', '1 204'], ['Years', '22'], ['Tremor', '0.04 mm']],
    quote: 'I do not sell chrome. I sell the morning you wake up and want to use it.',
  },
  {
    img: '/assets/img/ripper-02.webp',
    name: 'Ines “Stitch” Varga',
    role: 'Co-founder // bioengineer',
    line: 'DERMA · PULSE',
    stats: [['Installs', '1 019'], ['Years', '17'], ['Tremor', '0.06 mm']],
    quote: 'Skin is the oldest armour there is. I just give it a firmware update.',
  },
  {
    img: '/assets/img/ripper-03.webp',
    name: 'Tomas Reyes',
    role: 'Patient zero // arms tech',
    line: 'HELIX · STRIDE',
    stats: [['Installs', '846'], ['Years', '6'], ['Grip', '2.4 kN']],
    quote: 'I test every arm on myself first. Mostly on purpose.',
  },
  {
    img: '/assets/img/ripper-04.webp',
    name: 'Kaito “Ghost” Arai',
    role: 'Optics // firmware',
    line: 'OCULUS',
    stats: [['Installs', '831'], ['Years', '9'], ['Patches', '312']],
    quote: 'If I cannot read the code, it does not go behind your eye.',
  },
];

const LEVEL = { open: 'Open', restricted: 'Restricted', redacted: 'Redacted' };
const redact = (t) => t.replace(/\[\[(.+?)\]\]/g, (_, s) => `<mark class="lb-rd" title="Clearance required"><span>${s}</span></mark>`);

/* ───── archive ───── */
function initArchive(root) {
  const list = $('[data-lb-files]', root);
  const viewer = $('[data-lb-viewer]', root);
  if (!list || !viewer) return;

  list.innerHTML = ARCHIVE.map(
    (f, i) => `
    <button class="lb-file lb-file--${f.level}" type="button" role="tab" id="lb-file-${f.id}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" data-file="${i}">
      <span class="lb-file__id mono">File ${f.id}</span>
      <span class="lb-file__title">${f.title}</span>
      <span class="lb-file__meta mono"><span>${f.date}</span><span class="lb-lvl lb-lvl--${f.level}">${LEVEL[f.level]}</span></span>
    </button>`
  ).join('');

  const show = (i, animate) => {
    const f = ARCHIVE[i];
    const prev = (i - 1 + ARCHIVE.length) % ARCHIVE.length;
    const next = (i + 1) % ARCHIVE.length;
    // roving tabindex: Tab reaches only the open file, arrows move between files
    $$('[data-file]', list).forEach((b) => {
      const on = b.dataset.file === String(i);
      b.setAttribute('aria-selected', on);
      b.tabIndex = on ? 0 : -1;
    });
    if (animate && list.scrollWidth > list.clientWidth + 2) {
      const tab = $(`[data-file="${i}"]`, list);
      list.scrollTo({ left: tab.offsetLeft - list.firstElementChild.offsetLeft, behavior: reduceMotion ? 'auto' : 'smooth' });
    }
    viewer.setAttribute('aria-labelledby', `lb-file-${f.id}`);
    viewer.dataset.level = f.level;
    viewer.innerHTML = `
      <header class="lb-doc__top mono">
        <span>NXF // Archive // File ${f.id}</span>
        <span class="lb-lvl lb-lvl--${f.level}">${LEVEL[f.level]}</span>
      </header>
      <div class="lb-doc__grid">
        <div class="lb-doc__main">
          <p class="mono lb-doc__tag">${f.tag} // ${f.date}</p>
          <h3 class="lb-doc__title" data-doc-title>${f.title}</h3>
          <div class="lb-doc__body">${f.body.map((p) => `<p>${redact(p)}</p>`).join('')}</div>
          <p class="lb-doc__sign mono">Signed // ${redact(f.sign)}</p>
        </div>
        <aside class="lb-doc__side">
          <figure class="lb-doc__att${f.level === 'redacted' ? ' is-withheld' : ''}">
            <img src="${f.att.img}" data-fallback="${f.att.fb}" alt="" />
            <figcaption class="mono"><span>${f.att.kind} // A-${f.id}-1</span><span>${redact(f.att.cap)}</span></figcaption>
          </figure>
          <dl class="lb-doc__info mono">
            <div><dt>Filed</dt><dd>${f.date}</dd></div>
            <div><dt>Type</dt><dd>${f.tag}</dd></div>
            <div><dt>Pages</dt><dd>${pad(f.pages)}</dd></div>
            <div><dt>Clearance</dt><dd class="lb-doc__lvl">${LEVEL[f.level]}</dd></div>
          </dl>
        </aside>
      </div>
      <footer class="lb-doc__foot mono">
        <button type="button" data-goto="${prev}">← File ${ARCHIVE[prev].id}</button>
        <span>${pad(i + 1)} / ${pad(ARCHIVE.length)}</span>
        <button type="button" data-goto="${next}">File ${ARCHIVE[next].id} →</button>
      </footer>
      <span class="lb-doc__sweep" aria-hidden="true"></span>`;
    // archive photo not generated yet → fall back to a shot from elsewhere on the site
    const att = $('.lb-doc__att img', viewer);
    att.addEventListener('error', () => {
      if (att.dataset.fallback && !att.src.endsWith(att.dataset.fallback)) att.src = att.dataset.fallback;
    });
    if (!animate || reduceMotion) return;
    gsap.fromTo($('[data-doc-title]', viewer), { opacity: 1 }, { duration: 0.6, scrambleText: { text: f.title, chars: GLYPHS, speed: 1 } });
    gsap.from($$('.lb-doc__body p, .lb-doc__sign, .lb-doc__info > div', viewer), { opacity: 0, y: 10, duration: 0.45, stagger: 0.06, delay: 0.15 });
    gsap.from($('.lb-doc__att', viewer), { clipPath: 'inset(0 0 100% 0)', duration: 0.6, ease: 'power3.inOut', clearProps: 'clipPath' });
    gsap.fromTo($('.lb-doc__sweep', viewer), { top: '0%', opacity: 1 }, { top: '100%', opacity: 0, duration: 0.7, ease: 'power2.in' });
  };

  viewer.addEventListener('click', (e) => {
    const b = e.target.closest('[data-goto]');
    if (!b) return;
    const back = b === $('[data-goto]', viewer); // first button = previous file
    show(Number(b.dataset.goto), true);
    // the buttons were re-rendered with the viewer: keep keyboard focus on the same one
    $$('[data-goto]', viewer)[back ? 0 : 1]?.focus({ preventScroll: true });
  });
  list.addEventListener('click', (e) => {
    const b = e.target.closest('[data-file]');
    if (b && b.getAttribute('aria-selected') !== 'true') show(Number(b.dataset.file), true);
  });
  // arrow keys move between files (tablist pattern)
  list.addEventListener('keydown', (e) => {
    if (!['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft'].includes(e.key)) return;
    e.preventDefault();
    const tabs = $$('[data-file]', list);
    const cur = tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true');
    const next = (cur + (e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
    tabs[next].focus();
    show(next, true);
  });
  show(0, false);
}

/* ───── timeline: sticky year follows the event in the middle of the screen ───── */
function initTimeline(root) {
  const listEl = $('[data-lb-events]', root);
  if (!listEl) return;
  listEl.innerHTML = EVENTS.map(
    (ev, i) => `
    <li class="lb-ev" data-ev="${i}">
      <span class="lb-ev__node" aria-hidden="true"></span>
      <p class="lb-ev__year mono">${ev.year} <span>// ${ev.tag}</span></p>
      <h3 class="lb-ev__title">${ev.title}</h3>
      <p class="lb-ev__text">${ev.text}</p>
    </li>`
  ).join('');

  const yearEl = $('[data-lb-year]', root);
  const stepEl = $('[data-lb-step]', root);
  const bar = $('[data-lb-progress]', root);
  $('[data-lb-total]', root).textContent = pad(EVENTS.length);
  let active = -1;
  const setActive = (i) => {
    if (i === active) return;
    active = i;
    $$('.lb-ev', listEl).forEach((el, k) => {
      el.classList.toggle('is-active', k === i);
      el.classList.toggle('is-past', k < i);
    });
    stepEl.textContent = pad(i + 1);
    const to = EVENTS[i].year;
    if (reduceMotion) {
      yearEl.textContent = to;
      return;
    }
    // the year rolls through the numbers in between instead of snapping, with a soft settle
    gsap.to(yearNum, {
      v: to,
      duration: Math.min(1.4, 0.6 + Math.abs(to - yearNum.v) * 0.08),
      ease: 'power2.inOut',
      overwrite: true,
      onUpdate: () => (yearEl.textContent = Math.round(yearNum.v)),
    });
    gsap.fromTo(yearEl, { y: 10, opacity: 0.55 }, { y: 0, opacity: 1, duration: 0.7, ease: 'power3.out', overwrite: 'auto' });
  };
  const yearNum = { v: EVENTS[0].year };
  setActive(0);

  $$('.lb-ev', listEl).forEach((el, i) =>
    ScrollTrigger.create({
      trigger: el,
      start: 'top 55%',
      end: 'bottom 55%',
      onToggle: (self) => self.isActive && setActive(i),
    })
  );
  const barTo = gsap.quickTo(bar, 'scaleX', { duration: 0.6, ease: 'power2.out' });
  ScrollTrigger.create({
    trigger: listEl,
    start: 'top 55%',
    end: 'bottom 55%',
    onUpdate: (self) => barTo(self.progress),
  });
}

/* ───── team ───── */
function initTeam(root) {
  const el = $('[data-lb-team]', root);
  if (!el) return;
  el.innerHTML = TEAM.map(
    (p, i) => `
    <article class="lb-rip chamfer">
      <figure class="lb-rip__media" data-asset>
        <img src="${p.img}" alt="${p.name}" width="1120" height="1400" loading="lazy" />
        <div class="asset-missing" aria-hidden="true"><span class="mono"><b>●</b> awaiting asset // ripper-${pad(i + 1)}</span></div>
        <span class="lb-rip__id mono">ID // NXF-R${pad(i + 1, 3)}</span>
        <span class="lb-rip__line mono">${p.line}</span>
      </figure>
      <div class="lb-rip__body">
        <p class="lb-rip__role mono">${p.role}</p>
        <h3 class="lb-rip__name">${p.name}</h3>
        <dl class="lb-rip__stats mono">${p.stats.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
        <blockquote class="lb-rip__quote">“${p.quote}”</blockquote>
      </div>
    </article>`
  ).join('');
  // phones: the cards become a sideways slider with a counter + progress line
  el.insertAdjacentHTML(
    'afterend',
    `<div class="lb-team__nav mono" aria-hidden="true">
       <span><b data-team-i>01</b> / ${pad(TEAM.length)}</span>
       <span class="lb-team__track"><i data-team-bar></i></span>
       <span>Swipe</span>
     </div>`
  );
  const nav = el.nextElementSibling;
  const idx = $('[data-team-i]', nav);
  const bar = $('[data-team-bar]', nav);
  const cards = $$('.lb-rip', el);
  const sync = () => {
    const max = el.scrollWidth - el.clientWidth;
    if (max <= 0) return;
    const t = el.scrollLeft / max;
    bar.style.transform = `scaleX(${(1 + t * (cards.length - 1)) / cards.length})`;
    const on = Math.round(t * (cards.length - 1));
    idx.textContent = pad(on + 1);
    cards.forEach((c, i) => c.classList.toggle('is-active', i === on)); // lit like on hover (phones only, see lab.css)
  };
  el.addEventListener('scroll', sync, { passive: true });
  addEventListener('resize', sync); // rotating a phone can turn the grid into the slider
  sync();

  // missing portrait → logo placeholder
  $$('[data-asset]', el).forEach((fig) => {
    const img = $('img', fig);
    const miss = () => fig.classList.add('is-missing');
    if (img.complete && !img.naturalWidth) miss();
    img.addEventListener('error', miss);
  });
}

/* ───── hero ───── */
function initHero(root) {
  startClock($('[data-lb-clock]', root), (d) => `${hms(d)} // −38 m`);
  // own hero shot (lab-hero) when it exists, otherwise the clinic still from the install protocol
  const fig = $('.lb__visual', root);
  const img = $('img', fig);
  const onMiss = () => {
    if (img.dataset.fallback && !img.src.endsWith(img.dataset.fallback)) img.src = img.dataset.fallback;
    else fig.classList.add('is-missing');
  };
  if (img.complete && !img.naturalWidth) onMiss();
  img.addEventListener('error', onMiss);

  const count = $('[data-lb-count]', root);
  const target = Number(count.dataset.lbCount);
  if (reduceMotion) {
    count.textContent = groupDigits(target);
    return;
  }
  const o = { v: 0 };
  gsap.to(o, { v: target, duration: 2, ease: 'power3.out', delay: 0.6, onUpdate: () => (count.textContent = groupDigits(o.v)) });

  gsap.from('.lb__title .line > span', { yPercent: 110, duration: 1.1, ease: 'expo.out', stagger: 0.12, delay: 0.1 });
  gsap.from('.lb__intro .hud-label, .lb__lead, .lb__intro .lb__ctas > *', { opacity: 0, y: 20, duration: 0.8, ease: 'power3.out', stagger: 0.08, delay: 0.35 });
  // wipe via --cut: the frame is a polygon, and inset() → polygon() can't be tweened (it jumped at the end)
  gsap.from(fig, { '--cut': '100%', duration: 0.9, ease: 'power3.out', delay: 0.1 });
  gsap.from('.lb__meta > div', { opacity: 0, y: 14, duration: 0.6, stagger: 0.06, delay: 0.6 });
  gsap.from('.lb__bg > *', { opacity: 0, duration: 1.2, stagger: 0.08, delay: 0.3 });
  // cold-storage band: image drifts slower than the page, copy rises in
  const band = $('.lb-band', root);
  if (band) {
    gsap.fromTo($('img', band), { yPercent: -10 }, { yPercent: 10, ease: 'none', scrollTrigger: { trigger: band, start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.from($$('.lb-band__copy > *', band), { opacity: 0, y: 30, duration: 0.9, ease: 'power3.out', stagger: 0.1, scrollTrigger: { trigger: band, start: 'top 65%' } });
  }

  // slow push-in on scroll
  gsap.to($('img', fig), { scale: 1.12, yPercent: 6, ease: 'none', scrollTrigger: { trigger: fig, start: 'top top', end: 'bottom top', scrub: true } });
}

export function initLab() {
  const root = $('[data-lb]');
  if (!root) return;
  initHero(root);
  initArchive(root);
  initTimeline(root);
  initTeam(root);
}
