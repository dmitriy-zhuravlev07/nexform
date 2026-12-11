import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { $, $$, pad, reduceMotion, GLYPHS, implantSrc } from './utils.js';
import { IMPLANTS } from './data.js';

gsap.registerPlugin(ScrollTrigger);

const NS = 'http://www.w3.org/2000/svg';

function slotHTML(imp, i) {
  return `
    <a class="slot slot--${imp.side}" href="/implant/?id=${imp.id}" data-id="${imp.id}">
      <span class="slot__text">
        <span class="slot__sys">${imp.system}</span>
        <span class="slot__name">${imp.name}</span>
        <span class="slot__state mono">${imp.slot} // <b data-state>No signal</b></span>
        <span class="slot__line">${imp.line}</span>
      </span>
      <span class="slot__box chamfer">
        <img ${implantSrc(imp.img, '72px')} alt="" loading="lazy" width="1000" height="1000" />
        <span class="slot__plus"></span>
        <span class="slot__idx mono">${pad(i + 1)}</span>
      </span>
    </a>`;
}

export function initCyberware() {
  const section = $('[data-cw]');
  if (!section) return;

  const stage = $('[data-cw-stage]', section);
  const body = $('[data-cw-body]', section);
  const svg = $('[data-cw-wires]', section);
  const spotsWrap = $('[data-cw-spots]', section);
  const pctEl = $('[data-cw-pct]', section);
  const foundEl = $('[data-cw-found]', section);
  const beamEl = $('[data-cw-beam]', section);
  const compatEl = $('[data-cw-compat]', section);

  /* ───── build slots, hotspots, wires ───── */
  const cols = { left: $('[data-cw-col="left"]', section), right: $('[data-cw-col="right"]', section) };
  const items = IMPLANTS.map((imp, i) => {
    cols[imp.side].insertAdjacentHTML('beforeend', slotHTML(imp, i));
    const slot = cols[imp.side].lastElementChild;

    const spot = document.createElement('span');
    spot.className = 'spot';
    spot.style.left = `${imp.spot[0] * 100}%`;
    spot.style.top = `${imp.spot[1] * 100}%`;
    spot.append(document.createElement('i'));
    spotsWrap.append(spot);

    const path = document.createElementNS(NS, 'path');
    const knot = document.createElementNS(NS, 'circle');
    knot.setAttribute('r', '2.5');
    svg.append(path, knot);

    return { imp, slot, spot, path, knot, box: $('.slot__box', slot), state: $('[data-state]', slot), found: false };
  });

  /* ───── wires: slot box → junction → hotspot ───── */
  const drawWires = () => {
    const st = stage.getBoundingClientRect();
    const br = body.getBoundingClientRect();
    if (!st.width || getComputedStyle(svg).display === 'none') return;
    svg.setAttribute('viewBox', `0 0 ${st.width} ${st.height}`);
    items.forEach(({ imp, box, path, knot }) => {
      const b = box.getBoundingClientRect();
      const left = imp.side === 'left';
      const sx = (left ? b.right : b.left) - st.left;
      const sy = b.top + b.height / 2 - st.top;
      const px = br.left - st.left + imp.spot[0] * br.width;
      const py = br.top - st.top + imp.spot[1] * br.height;
      const jx = left ? br.left - st.left + br.width * 0.12 : br.right - st.left - br.width * 0.12;
      path.setAttribute('d', `M${sx},${sy} H${jx} L${px},${py}`);
      knot.setAttribute('cx', jx);
      knot.setAttribute('cy', sy);
    });
  };
  new ResizeObserver(drawWires).observe(stage);
  ScrollTrigger.addEventListener('refresh', drawWires);

  /* ───── hover / focus ───── */
  const setFocus = (id) => {
    stage.classList.toggle('has-focus', !!id);
    items.forEach((it) => {
      const on = it.imp.id === id;
      it.slot.classList.toggle('is-focus', on);
      it.spot.classList.toggle('is-focus', on);
      it.path.classList.toggle('is-focus', on);
      it.knot.classList.toggle('is-focus', on);
    });
  };
  items.forEach(({ imp, slot }) => {
    slot.addEventListener('pointerenter', () => setFocus(imp.id));
    slot.addEventListener('focus', () => setFocus(imp.id));
    slot.addEventListener('pointerleave', () => setFocus(null));
    slot.addEventListener('blur', () => setFocus(null));
  });

  /* ───── scan progress ───── */
  const setFound = (it, on) => {
    if (it.found === on) return;
    it.found = on;
    [it.slot, it.spot, it.path, it.knot].forEach((el) => el.classList.toggle('is-found', on));
    gsap.killTweensOf(it.state);
    if (on && !reduceMotion) {
      gsap.to(it.state, { duration: 0.6, scrambleText: { text: 'Detected', chars: GLYPHS, speed: 1 } });
      // short glitch flicker on the slot box
      gsap.fromTo(it.box, { x: -3, filter: 'url(#fx-rgb)' }, { x: 0, filter: 'none', duration: 0.25, ease: 'steps(3)', clearProps: 'filter,transform' });
    } else {
      it.state.textContent = on ? 'Detected' : 'No signal';
    }
  };

  // readouts are rewritten only when what they show changes, not on every scroll frame
  let last = -1;
  let lastPct = -1;
  let lastN = -1;
  let lastDone = null;
  const update = (p) => {
    p = gsap.utils.clamp(0, 1, p);
    if (p === last) return;
    last = p;
    body.style.setProperty('--scan', `${p * 100}%`);
    const pct = Math.round(p * 100);
    if (pct !== lastPct) {
      lastPct = pct;
      pctEl.innerHTML = `${pad(pct, 3)}<small>%</small>`;
      beamEl.textContent = `Scan // ${pad(pct, 3)}%`;
    }
    let n = 0;
    items.forEach((it) => {
      const on = p >= it.imp.spot[1] + 0.012;
      setFound(it, on);
      if (on) n++;
    });
    if (n !== lastN) {
      lastN = n;
      foundEl.innerHTML = `${n}<small>/${items.length}</small>`;
    }
    const done = p >= 0.999;
    if (done !== lastDone) {
      lastDone = done;
      body.classList.toggle('is-done', done);
      compatEl.textContent = done ? `${items.length}/${items.length} cleared` : 'pending';
      compatEl.classList.toggle('ok', done);
    }
  };

  if (reduceMotion) {
    update(1);
    return;
  }

  const mm = gsap.matchMedia();
  // desktop: pin the section and let the scroll drive the scanner
  mm.add('(min-width: 901px) and (min-height: 701px)', () => {
    ScrollTrigger.create({
      trigger: section,
      start: 'top top',
      end: '+=160%',
      pin: true,
      onUpdate: (self) => update((self.progress - 0.04) / 0.82),
      onRefresh: drawWires,
    });
  });
  // mobile / short screens: scan while the body passes through the viewport
  mm.add('(max-width: 900px), (max-height: 700px)', () => {
    ScrollTrigger.create({
      trigger: body,
      start: 'top 70%',
      end: 'bottom 45%',
      onUpdate: (self) => update(self.progress),
    });
  });

  update(0);
  drawWires();
}
