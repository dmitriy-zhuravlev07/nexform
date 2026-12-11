// Vault: inventory grid (6 lines × 3 tiers) + inspector + side-by-side compare (max 3).
import { gsap } from 'gsap';
import { Flip } from 'gsap/Flip';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { $, $$, pad, reduceMotion, GLYPHS, implantSrc, groupDigits, SPEC_FMT } from './utils.js';
import { VAULT, VAULT_BY_ID, STAT_LABELS, SPEC_LABELS, TIERS, GROUPS } from './data.js';
import { lenis } from './scroll.js';

gsap.registerPlugin(Flip, ScrollTrigger);

const MAX_CMP = 3;
const LOCKED = 3; // classified slots after the inventory (Drop_02)
const credits = (n) => groupDigits(n);

// which direction wins in the compare table
const BEST = { reflex: 'max', power: 'max', risk: 'min', price: 'min', install: 'min', weight: 'min', draw: 'min', warranty: 'max' };

const SORTS = [
  ['default', '#', null],
  ['price', 'Price', (a, b) => a.price - b.price],
  ['reflex', 'Reflex', (a, b) => b.stats.reflex - a.stats.reflex],
  ['power', 'Output', (a, b) => b.stats.power - a.stats.power],
  ['risk', 'Risk', (a, b) => a.stats.risk - b.stats.risk],
];
const TIER_CHIPS = [['all', 'All tiers'], ...Object.entries(TIERS)];

const imgTag = (imp, extra = '') =>
  `<img ${implantSrc(imp.img, '(max-width: 760px) 34vw, 240px')} alt="" width="1000" height="1000" loading="lazy" ${extra}/>`;

const statRow = (key, v) => `
  <div class="vt-stat vt-stat--${key}">
    <dt>${STAT_LABELS[key]}</dt>
    <dd><span class="bar bar--seg" style="--v:${v}"></span><b class="mono">${Math.round(v * 100)}</b></dd>
  </div>`;

const slotHTML = (imp) => `
  <article class="vt-slot chamfer vt-slot--${imp.tier}" data-id="${imp.id}" data-group="${imp.group}" data-tier="${imp.tier}">
    <button class="vt-slot__btn" type="button" aria-pressed="false" aria-label="Inspect ${imp.name}"></button>
    <div class="vt-slot__top mono">
      <span class="vt-slot__idx"></span>
      <span class="vt-slot__tier">${TIERS[imp.tier]}</span>
    </div>
    <div class="vt-slot__media" aria-hidden="true">${imgTag(imp)}</div>
    <div class="vt-slot__info">
      <h3 class="vt-slot__name">${imp.name}</h3>
      <p class="vt-slot__meta mono"><span>${imp.mk} // ${imp.slot}</span><b>${credits(imp.price)} CR</b></p>
    </div>
    <button class="vt-slot__cmp mono" type="button" data-cmp="${imp.id}" aria-pressed="false">
      <i aria-hidden="true"></i><span>Compare</span>
    </button>
    <span class="vt-slot__flag mono" aria-hidden="true"><span>In compare</span><b></b></span>
    <span class="vt-slot__corners" aria-hidden="true"></span>
  </article>`;

const lockedHTML = () => `
  <article class="vt-slot vt-slot--locked chamfer" aria-label="Classified slot">
    <div class="vt-slot__top mono"><span class="vt-slot__idx"></span><span>Locked</span></div>
    <div class="vt-slot__lock">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z" /></svg>
      <p class="mono">Classified</p>
      <p class="mono vt-slot__lock-sub">Drop_02 // 2087</p>
    </div>
  </article>`;

const chips = (attr, list, counts, current) =>
  list
    .map(
      ([key, label]) =>
        `<button class="vt-chip mono" type="button" role="radio" aria-checked="${key === current}" data-${attr}="${key}">${label}${
          counts ? `<sup>${pad(counts(key))}</sup>` : ''
        }</button>`
    )
    .join('');

export function initVault() {
  const root = $('[data-vt]');
  if (!root) return;

  const grid = $('[data-vt-grid]', root);
  const filtersEl = $('[data-vt-filters]', root);
  const tiersEl = $('[data-vt-tierfilter]', root);
  const sortEl = $('[data-vt-sort]', root);
  const countEl = $('[data-vt-count]', root);
  const insp = $('[data-vt-insp]', root);
  const cmpTable = $('[data-vt-cmp]', root);
  const dock = $('[data-vt-dock]');
  const byId = (id) => VAULT_BY_ID.get(id);

  // sticky toolbar: its height offsets the sticky inspector, and the plate shows only while it is stuck
  const bar = $('.vt__bar', root);
  new ResizeObserver(() => root.style.setProperty('--vt-bar-h', `${bar.offsetHeight}px`)).observe(bar);
  const headerH = () => parseFloat(getComputedStyle(root).getPropertyValue('--header-h')) || 0;
  let stuckRaf = 0;
  const checkStuck = () => {
    stuckRaf = 0;
    const stuck = bar.getBoundingClientRect().top <= headerH() + 0.5 && scrollY > 0;
    if (stuck === bar.classList.contains('is-stuck')) return;
    // phones compact the stuck bar; a bottom margin keeps the space it leaves, so the cards don't jump
    // offsetTop, not the viewport rect: scroll anchoring would shift the rect along with the change
    const next = bar.nextElementSibling;
    const y0 = next.offsetTop;
    bar.style.marginBottom = '';
    bar.classList.toggle('is-stuck', stuck);
    if (!stuck) return;
    // margins collapse with the layout's own top margin, so measure and correct instead of guessing
    let m = Math.max(0, y0 - next.offsetTop + parseFloat(getComputedStyle(next).marginTop));
    bar.style.marginBottom = `${m}px`;
    m += y0 - next.offsetTop;
    bar.style.marginBottom = `${Math.max(0, m)}px`;
  };
  addEventListener('scroll', () => (stuckRaf ||= requestAnimationFrame(checkStuck)), { passive: true });
  // re-measure from the natural state: after the pickers are built (next frame) and on resize
  const restick = () => {
    bar.classList.remove('is-stuck');
    bar.style.marginBottom = '';
    checkStuck();
  };
  addEventListener('resize', () => requestAnimationFrame(restick));
  requestAnimationFrame(restick);
  const family = (fam) => VAULT.filter((imp) => imp.family === fam);

  /* ── build ── */
  grid.innerHTML = VAULT.map(slotHTML).join('') + lockedHTML().repeat(LOCKED);
  const slots = $$('.vt-slot[data-id]', grid);
  const locked = $$('.vt-slot--locked', grid);
  const slotOf = (id) => slots.find((s) => s.dataset.id === id);

  const state = { group: 'all', tier: 'all', sort: 'default', selected: null, cmp: [], mode: false };
  const modeBtn = $('[data-vt-mode]', root);

  filtersEl.innerHTML = chips('filter', GROUPS, (k) => (k === 'all' ? VAULT.length : VAULT.filter((i) => i.group === k).length), 'all');
  tiersEl.innerHTML = chips('tier', TIER_CHIPS, null, 'all');
  sortEl.insertAdjacentHTML('beforeend', chips('sort', SORTS, null, 'default'));

  // phones: the three chip rows fold into three drop-down listboxes (the chips stay the source of truth)
  const PICKS = [
    ['filter', 'System', GROUPS.map(([k, l]) => [k, `${l} · ${pad(k === 'all' ? VAULT.length : VAULT.filter((i) => i.group === k).length)}`]), filtersEl],
    ['tier', 'Tier', TIER_CHIPS.map(([k, l]) => [k, k === 'all' ? 'All' : l]), tiersEl],
    ['sort', 'Sort', SORTS.map(([k, l]) => [k, k === 'default' ? 'Default' : l]), sortEl],
  ];
  const picks = document.createElement('div');
  picks.className = 'vt-picks mono';
  picks.innerHTML = PICKS.map(
    ([attr, label, opts]) =>
      `<div class="vt-pick" data-vt-pick="${attr}">
         <button class="vt-pick__btn" type="button" aria-haspopup="listbox" aria-expanded="false">
           <span>${label}</span><b data-vt-pick-val>${opts[0][1]}</b>
         </button>
         <ul class="vt-pick__menu" role="listbox" aria-label="${label}">${opts
           .map(([k, l], n) => `<li role="option" aria-selected="${n === 0}" data-val="${k}" tabindex="-1">${l}</li>`)
           .join('')}</ul>
       </div>`
  ).join('');
  filtersEl.before(picks);
  const closePicks = (except) =>
    $$('.vt-pick', picks).forEach((p) => {
      if (p === except) return;
      p.classList.remove('is-open');
      $('.vt-pick__btn', p).setAttribute('aria-expanded', 'false');
    });
  picks.addEventListener('click', (e) => {
    const pick = e.target.closest('.vt-pick');
    if (!pick) return;
    const opt = e.target.closest('[data-val]');
    if (opt) {
      const host = PICKS.find(([a]) => a === pick.dataset.vtPick)[3];
      $(`[data-${pick.dataset.vtPick}="${opt.dataset.val}"]`, host)?.click();
      return closePicks();
    }
    const open = !pick.classList.contains('is-open');
    closePicks(pick);
    pick.classList.toggle('is-open', open);
    $('.vt-pick__btn', pick).setAttribute('aria-expanded', String(open));
    // focus lands on the current option so the arrow keys work straight away
    if (open) $('[aria-selected="true"]', pick)?.focus();
  });
  // listbox keys: arrows / Home / End move, Enter / Space pick, Esc / Tab close
  picks.addEventListener('keydown', (e) => {
    const opt = e.target.closest('[role="option"]');
    if (!opt) return;
    const pick = opt.closest('.vt-pick');
    const opts = $$('[role="option"]', pick);
    const i = opts.indexOf(opt);
    const moveTo = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: opts.length - 1 }[e.key];
    if (moveTo !== undefined) {
      e.preventDefault();
      opts[Math.max(0, Math.min(opts.length - 1, moveTo))].focus();
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      opt.click();
      $('.vt-pick__btn', pick).focus();
    } else if (e.key === 'Escape') {
      closePicks();
      $('.vt-pick__btn', pick).focus();
    } else if (e.key === 'Tab') closePicks();
  });
  document.addEventListener('click', (e) => !picks.contains(e.target) && closePicks());
  addEventListener('keydown', (e) => e.key === 'Escape' && closePicks());

  /* ── filter + sort: matching items slide into place (Flip), the rest leave ── */
  const matches = (imp) => (state.group === 'all' || imp.group === state.group) && (state.tier === 'all' || imp.tier === state.tier);

  const applyView = (animate = true) => {
    const flipState = animate && !reduceMotion ? Flip.getState([...slots, ...locked]) : null;
    const fn = SORTS.find(([k]) => k === state.sort)[2];
    const order = fn ? [...VAULT].sort(fn) : VAULT;
    let n = 0;
    order.forEach((imp) => {
      const el = slotOf(imp.id);
      grid.append(el);
      el.hidden = !matches(imp);
      if (!el.hidden) $('.vt-slot__idx', el).textContent = pad(++n);
    });
    const showLocked = state.group === 'all' && state.tier === 'all';
    locked.forEach((l, k) => {
      grid.append(l);
      l.hidden = !showLocked;
      $('.vt-slot__idx', l).textContent = pad(n + k + 1);
    });
    countEl.textContent = `${pad(n)}/${pad(VAULT.length)}`;

    if (flipState) {
      Flip.from(flipState, {
        duration: 0.6,
        ease: 'power3.inOut',
        stagger: 0.015,
        absolute: true,
        onEnter: (els) => gsap.fromTo(els, { opacity: 0, scale: 0.92 }, { opacity: 1, scale: 1, duration: 0.45, delay: 0.2 }),
        onLeave: (els) => gsap.to(els, { opacity: 0, scale: 0.92, duration: 0.3 }),
        onComplete: () => ScrollTrigger.refresh(),
      });
    } else {
      ScrollTrigger.refresh();
    }
    // keep the inspector on something that is still on the shelf
    if (state.selected && !matches(byId(state.selected))) select(order.find(matches).id);
  };

  const setRadio = (el, attr, key) => {
    $$(`[data-${attr}]`, el).forEach((b) => b.setAttribute('aria-checked', b.dataset[attr] === key));
    const pick = $(`[data-vt-pick="${attr}"]`, picks);
    if (pick) {
      $$('[data-val]', pick).forEach((o) => o.setAttribute('aria-selected', o.dataset.val === key));
      $('[data-vt-pick-val]', pick).textContent = $(`[data-val="${key}"]`, pick).textContent;
    }
  };

  /* ── inspector ── */
  const f = (k) => $(`[data-i="${k}"]`, insp);
  const inspCmp = $('[data-vt-insp-cmp]', insp);
  const tierSwitch = $('[data-vt-tiers]', insp);

  const fillInspector = (imp) => {
    f('code').textContent = imp.code;
    f('tier').textContent = TIERS[imp.tier];
    f('tier').className = `vt-insp__tier vt-insp__tier--${imp.tier}`;
    f('sys').textContent = `${imp.system} // ${imp.slot} // ${imp.mk}`;
    f('line').textContent = imp.line;
    f('price').textContent = credits(imp.price);
    f('link').href = `/implant/?id=${imp.id}`;
    const img = f('img');
    img.src = imp.img;
    img.alt = imp.name;
    f('stats').innerHTML = Object.entries(imp.stats).map(([k, v]) => statRow(k, v)).join('');
    f('specs').innerHTML = Object.entries(imp.specs)
      .map(([k, v]) => `<div><dt>${SPEC_LABELS[k]}</dt><dd>${SPEC_FMT[k](v)}</dd></div>`)
      .join('');
    tierSwitch.innerHTML = family(imp.family)
      .map(
        (v) => `<button class="vt-tier vt-tier--${v.tier} mono" type="button" role="radio" aria-checked="${v.id === imp.id}" data-pick="${v.id}">
            <span>${TIERS[v.tier]}</span><b>${credits(v.price)}</b>
          </button>`
      )
      .join('');
    syncInspectorCmp();
  };

  const select = (id, { scroll = false, quiet = false } = {}) => {
    if (!byId(id) || id === state.selected) return;
    const first = state.selected === null;
    state.selected = id;
    slots.forEach((s) => {
      const on = s.dataset.id === id;
      s.classList.toggle('is-selected', on);
      $('.vt-slot__btn', s).setAttribute('aria-pressed', on);
    });
    const imp = byId(id);
    fillInspector(imp);
    history.replaceState(null, '', `?id=${id}${location.hash}`);

    if (reduceMotion || first || quiet) {
      f('name').textContent = imp.name;
    } else {
      // signal swap: image wipes in with the RGB split, name decodes
      const img = f('img');
      gsap.fromTo(img, { clipPath: 'inset(0 0 100% 0)', filter: 'url(#fx-rgb) brightness(1.5)' }, {
        clipPath: 'inset(0 0 0% 0)', filter: 'url(#fx-rgb) brightness(1)', duration: 0.5, ease: 'steps(6)',
        onComplete: () => gsap.set(img, { clearProps: 'filter,clipPath' }),
      });
      gsap.fromTo(f('name'), { opacity: 1 }, { duration: 0.6, scrambleText: { text: imp.name, chars: GLYPHS, speed: 1.2 } });
      gsap.from($$('.vt-stat, .vt-insp__specs > div', insp), { opacity: 0, x: -10, duration: 0.4, stagger: 0.04 });
    }
    if (scroll && matchMedia('(max-width: 1100px)').matches) {
      const y = insp.getBoundingClientRect().top + scrollY - 90;
      lenis ? lenis.scrollTo(y, { duration: 1 }) : scrollTo({ top: y, behavior: 'smooth' });
    }
  };

  /* ── phones: the inspector is a bottom sheet over the inventory, no trips up and down the page ── */
  const sheetMQ = matchMedia('(max-width: 760px)');
  const sheetBg = document.createElement('div');
  sheetBg.className = 'vt-sheet-bg';
  insp.before(sheetBg); // same stacking context as the sheet (.vt lifts itself while it is open)
  const body = document.createElement('div');
  body.className = 'vt-insp__body';
  body.setAttribute('data-lenis-prevent', '');
  body.append(...insp.childNodes);
  insp.append(body);
  insp.append($('.vt-insp__foot', body)); // price + actions stay pinned under the scrolling part on phones
  insp.insertAdjacentHTML(
    'afterbegin',
    '<button class="vt-insp__bar" type="button" aria-label="Close inspector"><span class="vt-insp__grab" aria-hidden="true"></span></button>'
  );
  let sheetOpen = false;
  let sheetOpener = null;
  const setSheet = (v) => {
    if (v === sheetOpen) return;
    sheetOpen = v;
    insp.classList.toggle('is-open', v);
    sheetBg.classList.toggle('is-open', v);
    document.documentElement.classList.toggle('sheet-open', v);
    if (v) {
      body.scrollTop = 0;
      lenis?.stop();
      // keyboard focus moves into the sheet and returns to the card that opened it
      sheetOpener = document.activeElement;
      $('.vt-insp__bar', insp).focus({ preventScroll: true });
    } else {
      lenis?.start();
      if (insp.contains(document.activeElement)) sheetOpener?.focus({ preventScroll: true });
      sheetOpener = null;
    }
  };
  $('.vt-insp__bar', insp).addEventListener('click', () => setSheet(false));
  sheetBg.addEventListener('click', () => setSheet(false));
  addEventListener('keydown', (e) => e.key === 'Escape' && setSheet(false));
  sheetMQ.addEventListener('change', (e) => !e.matches && setSheet(false));
  // pull the sheet down by its top edge (or from the top of its content): it follows the finger,
  // the backdrop fades with it, and on release it either carries on down or springs back
  let drag = null; // { y0, dy, h, vy, lastY, lastT, live }
  const endDrag = () => {
    insp.classList.remove('is-dragging');
    sheetBg.classList.remove('is-dragging');
    insp.style.removeProperty('translate');
    sheetBg.style.removeProperty('opacity');
    drag = null;
  };
  insp.addEventListener('touchstart', (e) => {
    if (!sheetOpen || e.touches.length > 1 || !(e.target.closest('.vt-insp__bar') || body.scrollTop <= 0)) return;
    const y = e.touches[0].clientY;
    drag = { y0: y, dy: 0, h: insp.offsetHeight, vy: 0, lastY: y, lastT: e.timeStamp, live: false };
  }, { passive: true });
  insp.addEventListener('touchmove', (e) => {
    if (!drag) return;
    const y = e.touches[0].clientY;
    const dy = y - drag.y0;
    if (!drag.live) {
      if (dy < -4) return void (drag = null); // pushing up: that is a scroll, not a dismiss
      if (dy < 6) return; // ignore jitter before the gesture is clear
      drag.live = true;
      insp.classList.add('is-dragging');
      sheetBg.classList.add('is-dragging');
    }
    const dt = Math.max(1, e.timeStamp - drag.lastT);
    drag.vy = 0.8 * ((y - drag.lastY) / dt) + 0.2 * drag.vy; // px/ms, lightly smoothed
    drag.lastY = y;
    drag.lastT = e.timeStamp;
    // past the top the sheet only gives a little, like it is held by the bottom edge
    drag.dy = dy >= 0 ? dy : -Math.min(12, Math.sqrt(-dy) * 1.5);
    insp.style.translate = `0 ${drag.dy}px`;
    sheetBg.style.opacity = String(1 - Math.max(0, drag.dy) / drag.h);
  }, { passive: true });
  const release = () => {
    if (!drag) return;
    const { live, dy, h, vy } = drag;
    if (!live) return void (drag = null);
    const close = dy > h * 0.28 || (vy > 0.45 && dy > 24);
    if (close) insp.classList.add('is-flung'); // continue the throw instead of the slow ease-in exit
    endDrag(); // inline values drop, so the CSS transition starts from where the finger let go
    if (close) {
      setSheet(false);
      setTimeout(() => insp.classList.remove('is-flung'), 450);
    }
  };
  insp.addEventListener('touchend', release);
  insp.addEventListener('touchcancel', release);

  /* ── compare ── */
  const full = () => state.cmp.length >= MAX_CMP;

  // compare mode: tapping a card adds / removes it instead of only inspecting it
  // leaving the mode empties the tray, so no card keeps an "In compare" flag
  const setMode = (on) => {
    if (state.mode === on) return;
    state.mode = on;
    if (!on) state.cmp = [];
    root.classList.toggle('is-cmp-mode', on);
    modeBtn.setAttribute('aria-pressed', on);
    $('span', modeBtn).textContent = on ? 'Exit compare' : 'Compare mode';
    const link = f('link');
    link.setAttribute('aria-disabled', on);
    link.tabIndex = on ? -1 : 0;
    renderCmp();
  };

  const syncInspectorCmp = () => {
    const on = state.cmp.includes(state.selected);
    const blocked = !on && full();
    inspCmp.setAttribute('aria-pressed', on);
    inspCmp.disabled = blocked;
    inspCmp.title = on ? 'Remove from compare' : blocked ? 'Compare tray is full — remove one first' : 'Add to compare';
    $('.btn__label', inspCmp).textContent = on ? `✓ Added ${state.cmp.indexOf(state.selected) + 1}/${MAX_CMP}` : blocked ? 'Tray full' : '+ Compare';
  };

  const shakeDock = () => {
    dock.classList.remove('is-shake');
    void dock.offsetWidth;
    dock.classList.add('is-shake');
  };

  const toggleCmp = (id) => {
    const i = state.cmp.indexOf(id);
    if (i >= 0) state.cmp.splice(i, 1);
    else if (!full()) state.cmp.push(id);
    else return shakeDock();
    if (!state.mode) return setMode(true); // first pick switches the mode on (and renders)
    renderCmp();
  };

  const scrollToCmp = () =>
    lenis ? lenis.scrollTo('#compare', { offset: -40, duration: 1.2 }) : $('#compare').scrollIntoView({ behavior: 'smooth' });

  const bestOf = (key, values) => {
    const pick = BEST[key] === 'max' ? Math.max : Math.min;
    return values.length > 1 ? pick(...values) : null;
  };

  const renderCmp = () => {
    const items = state.cmp.map((id) => byId(id));
    const isFull = full();

    // inventory state: added items wear their compare colour, the rest lock when the tray is full
    grid.classList.toggle('is-cmp-full', isFull);
    slots.forEach((s) => {
      const k = state.cmp.indexOf(s.dataset.id);
      const on = k >= 0;
      const btn = $('.vt-slot__cmp', s);
      const name = byId(s.dataset.id).name;
      s.classList.toggle('is-cmp', on);
      $('.vt-slot__flag b', s).textContent = on ? pad(k + 1) : '';
      btn.setAttribute('aria-pressed', on);
      btn.disabled = !on && isFull;
      $('span', btn).textContent = on ? 'Remove' : isFull ? 'Tray full' : state.mode ? 'Add' : 'Compare';
      btn.setAttribute('aria-label', on ? `Remove ${name} from compare` : `Add ${name} to compare`);
      $('.vt-slot__btn', s).setAttribute('aria-label', state.mode ? `${on ? 'Remove' : 'Add'} ${name} ${on ? 'from' : 'to'} compare` : `Inspect ${name}`);
    });
    syncInspectorCmp();

    // table: label column + three item columns (empty ones invite a pick)
    const cols = Array.from({ length: MAX_CMP }, (_, k) => items[k] || null);
    const head = cols
      .map((imp, k) =>
        imp
          ? `<div class="vt-cmp__item">
               <span class="vt-cmp__num mono">${pad(k + 1)}</span>
               ${imgTag(imp)}
               <div><p class="mono">${imp.code} // <span class="vt-cmp__tier--${imp.tier}">${TIERS[imp.tier]}</span></p><h3>${imp.name}</h3></div>
               <button class="vt-cmp__x" type="button" data-cmp="${imp.id}" aria-label="Remove ${imp.name} from compare"><i class="x" aria-hidden="true"></i></button>
             </div>`
          : `<button class="vt-cmp__empty mono" type="button" data-cmp-pick><span>+</span>Add from inventory</button>`
      )
      .join('');

    const rows = [];
    const row = (label, cellsHTML) => rows.push(`<div class="vt-cmp__label mono">${label}</div>${cellsHTML}`);
    const cells = (key, get, fmt, bar) => {
      const vals = items.map(get);
      const best = bestOf(key, vals);
      return cols
        .map((imp, k) => {
          if (!imp) return '<div class="vt-cmp__cell is-empty">—</div>';
          const v = vals[k];
          const win = best !== null && v === best;
          return `<div class="vt-cmp__cell${bar ? ' has-bar' : ''}${win ? ' is-best' : ''}${key === 'risk' ? ' is-risk' : ''}">
              ${bar ? `<span class="bar bar--seg" style="--v:${v}"></span>` : ''}<b>${fmt(v)}</b><i class="mono">${win ? 'Best' : ''}</i>
            </div>`;
        })
        .join('');
    };
    Object.keys(STAT_LABELS).forEach((key) => row(STAT_LABELS[key], cells(key, (imp) => imp.stats[key], (v) => Math.round(v * 100), true)));
    Object.keys(SPEC_LABELS).forEach((key) => row(SPEC_LABELS[key], cells(key, (imp) => imp.specs[key], SPEC_FMT[key], false)));
    row('Price', cells('price', (imp) => imp.price, (v) => `${credits(v)} CR`, false));

    cmpTable.innerHTML = `<div class="vt-cmp__label vt-cmp__label--head mono">${pad(items.length)} / ${pad(MAX_CMP)} loaded</div>${head}${rows.join('')}`;
    cmpTable.classList.toggle('is-empty', !items.length);

    // dock
    const added = state.cmp.filter((id) => !shown.includes(id));
    shown = [...state.cmp];
    $('[data-vt-dock-n]', dock).textContent = items.length;
    $('[data-vt-dock-slots]', dock).innerHTML = cols
      .map((imp, k) =>
        imp
          ? `<span class="vt-dock__item" title="${imp.name}">${imgTag(imp)}<em class="mono">${pad(k + 1)}</em>
               <button type="button" data-cmp="${imp.id}" aria-label="Remove ${imp.name} from compare"><i class="x" aria-hidden="true"></i></button></span>`
          : '<i class="vt-dock__empty"></i>'
      )
      .join('');
    $('[data-vt-run]', dock).classList.toggle('is-off', items.length < 2);
    updateDock();
    if (!reduceMotion) {
      added.forEach((id) => {
        const it = $(`[data-cmp="${id}"]`, dock)?.parentElement;
        if (it) gsap.from(it, { scale: 0.3, opacity: 0, duration: 0.45, ease: 'back.out(2.2)', delay: 0.05 });
      });
    }
  };
  let shown = [];

  let cmpInView = false;
  const updateDock = () => {
    const show = state.mode && !cmpInView;
    if (show === !dock.hidden) return;
    if (show) {
      dock.hidden = false;
      if (!reduceMotion) gsap.fromTo(dock, { yPercent: 140 }, { yPercent: 0, duration: 0.5, ease: 'power3.out' });
    } else if (reduceMotion) {
      dock.hidden = true;
    } else {
      gsap.to(dock, { yPercent: 140, duration: 0.35, ease: 'power2.in', onComplete: () => (dock.hidden = true) });
    }
  };
  ScrollTrigger.create({
    trigger: '#compare',
    start: 'top 85%',
    end: 'bottom top',
    onToggle: (self) => {
      cmpInView = self.isActive;
      updateDock();
    },
  });

  /* ── events ── */
  filtersEl.addEventListener('click', (e) => {
    const b = e.target.closest('[data-filter]');
    if (!b || b.dataset.filter === state.group) return;
    state.group = b.dataset.filter;
    setRadio(filtersEl, 'filter', state.group);
    applyView();
  });
  tiersEl.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tier]');
    if (!b || b.dataset.tier === state.tier) return;
    state.tier = b.dataset.tier;
    setRadio(tiersEl, 'tier', state.tier);
    applyView();
  });
  sortEl.addEventListener('click', (e) => {
    const b = e.target.closest('[data-sort]');
    if (!b || b.dataset.sort === state.sort) return;
    state.sort = b.dataset.sort;
    setRadio(sortEl, 'sort', state.sort);
    applyView();
  });
  grid.addEventListener('click', (e) => {
    const cmp = e.target.closest('[data-cmp]');
    if (cmp) return toggleCmp(cmp.dataset.cmp);
    const slot = e.target.closest('.vt-slot[data-id]');
    if (!slot) return;
    if (state.mode) {
      toggleCmp(slot.dataset.id);
      select(slot.dataset.id, { quiet: sheetMQ.matches });
    } else if (sheetMQ.matches) {
      select(slot.dataset.id);
      setSheet(true);
    } else {
      select(slot.dataset.id, { scroll: true });
    }
  });
  modeBtn.addEventListener('click', () => setMode(!state.mode));
  $('[data-vt-mode-exit]', dock).addEventListener('click', () => setMode(false));
  $('[data-vt-dock-slots]', dock).addEventListener('click', (e) => {
    const x = e.target.closest('[data-cmp]');
    if (x) toggleCmp(x.dataset.cmp);
  });
  f('link').addEventListener('click', (e) => {
    if (state.mode) e.preventDefault();
  });
  tierSwitch.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pick]');
    if (b) select(b.dataset.pick);
  });
  inspCmp.addEventListener('click', () => toggleCmp(state.selected));
  $('[data-vt-cmp-line]', insp).addEventListener('click', () => {
    // the whole line — lite, core, apex — straight into the tray
    setSheet(false);
    state.cmp = family(byId(state.selected).family).map((imp) => imp.id);
    state.mode ? renderCmp() : setMode(true);
    scrollToCmp();
  });
  cmpTable.addEventListener('click', (e) => {
    const x = e.target.closest('[data-cmp]');
    if (x) return toggleCmp(x.dataset.cmp);
    if (e.target.closest('[data-cmp-pick]')) {
      const y = grid.getBoundingClientRect().top + scrollY - 140;
      lenis ? lenis.scrollTo(y, { duration: 1.2 }) : scrollTo({ top: y, behavior: 'smooth' });
    }
  });
  $('[data-vt-run]', dock).addEventListener('click', (e) => {
    e.preventDefault();
    scrollToCmp();
  });

  /* ── start: ?id= preselects (links from the landing), default = Helix Core ── */
  const start = new URLSearchParams(location.search).get('id');
  applyView(false);
  select(byId(start) ? start : 'helix');
  renderCmp();

  if (!reduceMotion) {
    gsap.from([...slots, ...locked], {
      opacity: 0,
      y: 30,
      duration: 0.7,
      ease: 'power3.out',
      stagger: { each: 0.04, grid: 'auto' },
      delay: 0.2,
      clearProps: 'opacity,transform',
    });
    if (!sheetMQ.matches) gsap.from(insp, { opacity: 0, x: 40, duration: 0.9, ease: 'power3.out', delay: 0.35 });
  }
}
