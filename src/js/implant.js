// Implant spec sheet: /implant/?id=<vault id>. Everything is rendered from data.js.
import { gsap } from 'gsap';
import { $, $$, pad, reduceMotion, GLYPHS, implantSrc, groupDigits, fmtMin, SPEC_FMT } from './utils.js';
import { lenis } from './scroll.js';
import { VAULT, VAULT_BY_ID, LOGS, PARTS, SYNC_H, STAT_LABELS, SPEC_LABELS, TIERS, GROUPS } from './data.js';

const credits = (n) => groupDigits(n);
const GROUP_LABEL = Object.fromEntries(GROUPS);
const SCAN_MIN = 40;

export function initImplant() {
  const root = $('[data-im]');
  if (!root) return;

  const f = (k) => $(`[data-im-f="${k}"]`, root);
  let current = null;

  // rank among all 18 builds of the drop (risk: lower is better)
  const rankOf = (imp, k) => 1 + VAULT.filter((v) => (k === 'risk' ? v.stats[k] < imp.stats[k] : v.stats[k] > imp.stats[k])).length;
  const statBlock = (imp) =>
    Object.entries(imp.stats)
      .map(([k, v]) => {
        const r = rankOf(imp, k);
        return `
        <div class="im__stat im__stat--${k}">
          <dt class="mono">${STAT_LABELS[k]}</dt>
          <dd><b>${Math.round(v * 100)}</b><small class="mono">/100</small></dd>
          <em class="mono${r <= 3 ? ' is-top' : ''}">#${pad(r)}<small>/${VAULT.length}</small></em>
          <span class="bar bar--seg" style="--v:${v}"></span>
        </div>`;
      })
      .join('');

  const sheet = (imp) => {
    const rows = [
      ...Object.entries(imp.specs).map(([k, v]) => [SPEC_LABELS[k], SPEC_FMT[k](v)]),
      ['Tier', TIERS[imp.tier]],
      ['Build', imp.mk],
      ['Code', imp.code],
      ['Units in drop', '2 086'],
    ];
    return rows.map(([k, v], i) => `<div><dt><i>${pad(i + 1)}</i>${k}</dt><dd>${v}</dd></div>`).join('');
  };

  // three phases as a vertical timeline; bar lengths on a log scale so a 72 h sync does not crush a 40 min scan
  const install = (imp) => {
    const steps = [
      ['01', 'Scan', SCAN_MIN, 'Clinic // walk-in', 'Full-body map and a compatibility check.'],
      ['02', 'Fuse', imp.specs.install, 'Ripper chair // local', 'The implant goes in. A licensed ripper, a clean room.'],
      ['03', 'Sync', SYNC_H[imp.tier] * 60, 'Home // bed rest', 'Neural calibration. Sleep, eat, let the brain learn the new part.'],
    ];
    const w = steps.map(([, , m]) => Math.log(1 + m));
    const max = Math.max(...w);
    const total = steps.reduce((a, [, , m]) => a + m, 0);
    return `
      <ol class="im__phases">
        ${steps
          .map(
            ([n, name, m, where, note], i) => `
          <li class="im__phase im__phase--${i}" style="--w:${(w[i] / max).toFixed(4)}">
            <span class="im__phase-node" aria-hidden="true"></span>
            <p class="im__phase-head mono"><span><i>${n}</i>${name}</span><span>${where}</span></p>
            <div class="im__phase-row"><span class="im__phase-bar"></span><b>${fmtMin(m)}</b></div>
            <small>${note}</small>
          </li>`
          )
          .join('')}
      </ol>
      <dl class="im__install-total mono">
        <div><dt>Total</dt><dd>${fmtMin(total)}</dd></div>
        <div><dt>In the chair</dt><dd>${fmtMin(imp.specs.install)}</dd></div>
        <div><dt>Back on the street</dt><dd>Day ${Math.max(1, Math.ceil(total / 1440))}</dd></div>
      </dl>`;
  };

  const ladder = (imp) =>
    VAULT.filter((v) => v.family === imp.family)
      .map((v) => {
        const on = v.id === imp.id;
        const rows = Object.entries(v.stats)
          .map(([k, val]) => {
            const d = Math.round((val - imp.stats[k]) * 100);
            const good = k === 'risk' ? d < 0 : d > 0;
            const delta = on || !d ? '' : `<em class="${good ? 'is-up' : 'is-down'}">${d > 0 ? '+' : '−'}${Math.abs(d)}</em>`;
            return `<div class="im__rung-stat im__rung-stat--${k}"><dt class="mono">${STAT_LABELS[k]}</dt><dd><span class="bar bar--seg" style="--v:${val}"></span><b class="mono">${Math.round(val * 100)}</b>${delta}</dd></div>`;
          })
          .join('');
        return `
        <a class="im__rung im__rung--${v.tier} chamfer${on ? ' is-current' : ''}" href="/implant/?id=${v.id}" data-pick="${v.id}" ${on ? 'aria-current="page"' : ''}>
          <span class="im__rung-top mono"><span>${TIERS[v.tier]}</span><span>${on ? 'Viewing' : 'Switch →'}</span></span>
          <img ${implantSrc(v.img, '(max-width: 900px) 44vw, 260px')} alt="" width="1000" height="1000" loading="lazy" />
          <h3>${v.name}</h3>
          <dl>${rows}</dl>
          <span class="im__rung-price"><b>${credits(v.price)}</b><small class="mono">CR</small></span>
        </a>`;
      })
      .join('');

  const log = (imp) => {
    const core = VAULT.find((v) => v.family === imp.family && v.tier === 'core');
    const entry = LOGS.find((l) => l.implant === core.name);
    if (!entry) return '';
    return `
      <div class="im__log-img"><img src="${entry.img}" alt="${entry.handle}" width="1120" height="1400" loading="lazy" /><span class="mono"><i></i>Rec ${entry.duration}</span></div>
      <figcaption>
        <p class="hud-label">Field log // ${entry.id}</p>
        <blockquote>“${entry.quote}”</blockquote>
        <p class="im__log-who"><b>${entry.handle}</b><span class="mono">${entry.role} // ${entry.district}</span><span class="mono">Day ${pad(entry.day, 3)} on ${core.name} // sync ${entry.sync}%</span></p>
      </figcaption>`;
  };

  const more = (imp) =>
    VAULT.filter((v) => v.tier === 'core' && v.family !== imp.family)
      .map(
        (v) => `
        <a class="im__mini chamfer" href="/implant/?id=${v.id}">
          <img ${implantSrc(v.img, '(max-width: 900px) 30vw, 180px')} alt="" width="1000" height="1000" loading="lazy" />
          <span class="mono">${GROUP_LABEL[v.group]}</span>
          <h3>${v.name}</h3>
          <b class="mono">${credits(v.price)} CR</b>
        </a>`
      )
      .join('');

  /* callouts: anchors are found on the render itself (nearest opaque pixel to a target spot) */
  const pinsEl = $('[data-im-pins]', root);
  const PIN_SPOTS = [
    { at: [24, 30], kind: 'left', len: 9 },
    { at: [66, 66], kind: 'down', len: 11 },
    { at: [26, 70], kind: 'left', len: 7 },
  ];
  const alphaMap = (img) => {
    const N = 64;
    const c = document.createElement('canvas');
    c.width = c.height = N;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, N, N);
    const d = ctx.getImageData(0, 0, N, N).data;
    const pts = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (d[(y * N + x) * 4 + 3] > 200) pts.push([((x + 0.5) / N) * 100, ((y + 0.5) / N) * 100]);
    return pts;
  };
  const nearest = (pts, [tx, ty]) => {
    let best = [tx, ty];
    let bd = Infinity;
    for (const [x, y] of pts) {
      const dd = (x - tx) ** 2 + (y - ty) ** 2;
      if (dd < bd) { bd = dd; best = [x, y]; }
    }
    return best;
  };
  const buildPins = (imp, img) => {
    let pts = [];
    try { pts = alphaMap(img); } catch { /* not decoded: fall back to the raw spots */ }
    pinsEl.innerHTML = PIN_SPOTS.map((spot, i) => {
      const [x, y] = pts.length ? nearest(pts, spot.at) : spot.at;
      const [name, spec] = PARTS[imp.family][i];
      return `<span class="callout callout--${spot.kind}" style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%;--len:${spot.len}cqw">
          <span class="callout__dot"></span><span class="callout__line"></span>
          <span class="callout__label"><b>${name}</b><span class="mono">${spec}</span></span>
        </span>`;
    }).join('');
  };
  // callouts unfold once the stage has settled: dot pops, line draws, label wipes open (transform / clip only)
  let pinsTl;
  const pinsIn = (delay = 0) => {
    if (reduceMotion) return;
    pinsTl?.kill();
    const outs = $$('.callout', pinsEl);
    pinsTl = gsap.timeline({ delay });
    outs.forEach((c, i) => {
      const t = i * 0.22;
      pinsTl
        .fromTo($('.callout__dot', c), { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.35, ease: 'back.out(3)' }, t)
        .fromTo($('.callout__line', c), { scale: 0 }, { scale: 1, duration: 0.45, ease: 'power2.inOut' }, t + 0.12)
        .fromTo(
          $('.callout__label', c),
          { clipPath: 'inset(0 100% 0 0)', opacity: 0 },
          { clipPath: 'inset(0 0% 0 0)', opacity: 1, duration: 0.45, ease: 'power3.out', clearProps: 'clipPath' },
          t + 0.42
        );
    });
  };
  let firstPins = true;
  const placePins = (imp, img) => {
    const go = () => {
      if (current !== imp.id) return;
      buildPins(imp, img);
      // first paint waits for the stage intro (scale-in) to finish so the two do not fight for frames
      pinsIn(firstPins ? 1.1 : 0.35);
      firstPins = false;
    };
    img.decode ? img.decode().then(go, go) : go();
  };

  const render = (id, { animate = false } = {}) => {
    const imp = VAULT_BY_ID.get(id) ?? VAULT_BY_ID.get('helix');
    current = imp.id;
    document.title = `${imp.name} — NEXFORM`;
    root.dataset.tier = imp.tier;

    f('code').textContent = imp.code;
    const crumb = $('[data-im-crumb-group]', root);
    crumb.textContent = GROUP_LABEL[imp.group];
    f('label').textContent = `Spec sheet // ${imp.code}`;
    f('line').textContent = imp.line;
    f('price').textContent = credits(imp.price);
    f('vault').href = `/vault/?id=${imp.id}`;
    f('system').textContent = imp.system;
    f('slot').textContent = imp.slot;
    f('mk').textContent = `${imp.mk} // ${TIERS[imp.tier]}`;
    f('bgword').textContent = imp.family.toUpperCase();
    f('side').textContent = imp.code;
    const img = f('img');
    img.src = imp.img;
    img.alt = imp.name;
    pinsEl.innerHTML = '';
    placePins(imp, img);

    $('[data-im-tiers]', root).innerHTML = VAULT.filter((v) => v.family === imp.family)
      .map(
        (v) => `<button class="vt-tier vt-tier--${v.tier} mono" type="button" role="radio" aria-checked="${v.id === imp.id}" data-pick="${v.id}">
            <span>${TIERS[v.tier]}</span><b>${credits(v.price)}</b></button>`
      )
      .join('');
    $('[data-im-stats]', root).innerHTML = statBlock(imp);
    $('[data-im-sheet]', root).innerHTML = sheet(imp);
    $('[data-im-install]', root).innerHTML = install(imp);
    const lad = $('[data-im-ladder]', root);
    lad.innerHTML = ladder(imp);
    // phones/tablets: the ladder is a carousel; start it on the tier being viewed
    const cur = $('.is-current', lad);
    if (cur && lad.scrollWidth > lad.clientWidth + 2) lad.scrollLeft = cur.offsetLeft - lad.firstElementChild.offsetLeft;
    $('[data-im-more]', root).innerHTML = more(imp);
    const logHTML = log(imp);
    const logEl = $('[data-im-log]', root);
    logEl.innerHTML = logHTML;
    logEl.hidden = !logHTML;
    logEl.parentElement.classList.toggle('no-log', !logHTML);

    if (!animate || reduceMotion) {
      f('name').textContent = imp.name;
      return;
    }
    gsap.fromTo(img, { clipPath: 'inset(0 0 100% 0)', filter: 'url(#fx-rgb) brightness(1.5)' }, {
      clipPath: 'inset(0 0 0% 0)', filter: 'url(#fx-rgb) brightness(1)', duration: 0.55, ease: 'steps(6)',
      onComplete: () => gsap.set(img, { clearProps: 'filter,clipPath' }),
    });
    gsap.fromTo(f('name'), { opacity: 1 }, { duration: 0.7, scrambleText: { text: imp.name, chars: GLYPHS, speed: 1.2 } });
    gsap.from($$('.im__stat', root), { opacity: 0, x: -12, duration: 0.4, stagger: 0.05 });
  };

  // tier switches re-render in place (no reload) and keep the URL shareable
  root.addEventListener('click', (e) => {
    const pick = e.target.closest('[data-pick]');
    if (!pick || pick.dataset.pick === current) return;
    e.preventDefault();
    history.replaceState(null, '', `?id=${pick.dataset.pick}`);
    render(pick.dataset.pick, { animate: true });
    if (pick.closest('[data-im-ladder]')) {
      lenis ? lenis.scrollTo(0, { duration: 1.2 }) : scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    }
  });

  const asked = new URLSearchParams(location.search).get('id');
  render(asked);
  // unknown or missing id falls back to the flagship: keep the address bar honest about what is shown
  if (asked !== current) history.replaceState(null, '', `?id=${current}`);

  if (!reduceMotion) {
    gsap.from('.im__stage', { opacity: 0, scale: 0.94, duration: 1.1, ease: 'power3.out', delay: 0.15 });
    gsap.from('.im__intro > *, .im__crumbs', { opacity: 0, y: 24, duration: 0.8, ease: 'power3.out', stagger: 0.07, delay: 0.1 });
    gsap.from('.im__bg > *', { opacity: 0, duration: 1.2, stagger: 0.1, delay: 0.3 });
  }
}
