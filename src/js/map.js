// Map: /map/ — Find a ripper. A procedural, pseudo-3D Obsidian Bay drawn on canvas,
// with HTML pins for the branches and a contact panel on the left.
import { gsap } from 'gsap';
import { $, $$, pad, reduceMotion, GLYPHS, startClock, hms } from './utils.js';

/* ───────── data ───────── */
const TYPES = { flagship: 'Flagship', clinic: 'Clinic', night: 'Night chair', popup: 'Pop-up' };

const BRANCHES = [
  {
    code: 'NXF-04', name: 'Sublevel 04', type: 'flagship', district: 'Harbor', at: [138, 118],
    address: '1180 Harbor St., Sublevel 04 — use the old morgue ramp', hours: [0, 24],
    line: '#0404-HARBOR', ripper: 'Dr. Mara Vale', chairs: 4, queue: '3 h 10 min',
    spec: 'Full spectrum. The only chair cleared for Apex installs.',
  },
  {
    code: 'NXF-07', name: 'Pale Ward', type: 'clinic', district: 'Pale Ward', at: [98, 70],
    address: '77 Ward Row, under the dead Halcyon sign', hours: [10, 4],
    line: '#0707-WARD', ripper: 'Ines “Stitch” Varga', chairs: 2, queue: '45 min',
    spec: 'Bioware and cardiac. PULSE installs and tune-ups.',
  },
  {
    code: 'NXF-11', name: 'Kessler Heights', type: 'clinic', district: 'Kessler Heights', at: [196, 64],
    address: '311 Ascent Ave., level 62 — lift C only', hours: [9, 23],
    line: '#1111-ASCENT', ripper: 'Kaito “Ghost” Arai', chairs: 3, queue: '1 h 20 min',
    spec: 'Optics and firmware. OCULUS and SYNAPSE calibration.',
  },
  {
    code: 'NXF-15', name: 'Pier 9', type: 'night', district: 'Pier 9', at: [192, 168],
    address: 'Pier 9, container 15C — knock twice, then once', hours: [20, 8],
    line: '#1515-PIER', ripper: 'Tomas Reyes', chairs: 2, queue: '20 min',
    spec: 'Arms and hands. HELIX fittings for people who lift for a living.',
  },
  {
    code: 'NXF-19', name: 'Neon Mile', type: 'clinic', district: 'Neon Mile', at: [224, 112],
    address: '1919 Neon Mile, through the noodle bar kitchen', hours: [12, 6],
    line: '#1919-MILE', ripper: 'Rae Osei', chairs: 2, queue: '1 h 05 min',
    spec: 'Legs and spine. STRIDE fittings and gait tuning.',
  },
  {
    code: 'NXF-M1', name: 'The Van', type: 'popup', district: 'Old Docks', at: [100, 164],
    address: 'Moves nightly. Tonight: Old Docks, lot 6', hours: [22, 5],
    line: '#M1-ROAM', ripper: 'On rotation', chairs: 1, queue: 'Walk-up',
    spec: 'Firmware patches, check-ups and emergency removals.',
  },
];

const DISTRICTS = [
  { name: 'Pale Ward', at: [96, 56] },
  { name: 'Harbor', at: [118, 106] },
  { name: 'Old Docks', at: [96, 178] },
  { name: 'Kessler Heights', at: [204, 48] },
  { name: 'Neon Mile', at: [232, 98] },
  { name: 'Pier 9', at: [204, 182] },
  { name: 'Uptown', at: [112, 16] },
  { name: 'Foundry Row', at: [34, 104] },
  { name: 'Ashgrove', at: [36, 160] },
  { name: 'Glasshouse', at: [264, 24] },
  { name: 'Saltmarsh', at: [272, 160] },
  { name: 'Spire', at: [214, -36] },
  { name: 'Northgate', at: [96, -34] },
  { name: 'Rustbelt', at: [-8, 30] },
  { name: 'Tidewall', at: [314, 60] },
  { name: 'Obsidian Bay', at: [158, 206], water: true },
  { name: 'Vale Reservoir', at: [52, 48], water: true },
  { name: 'Vale River', at: [150, 34], water: true },
];

/* ───────── world ───────── */
// world bounds (the branch network sits around x 100–225, y 60–170; the rest is city to get lost in)
const X0 = -40;
const Y0 = -84;
const X1 = 340;
const Y1 = 240;
const W = X1 - X0;
const H = Y1 - Y0;
const VIEW_ANGLE = (-16 * Math.PI) / 180; // map is turned a little, like a camera on a drone
const TILT = 0.6; // squash of the ground plane
const LIFT = 0.85; // how tall a unit of height reads on screen
const TEX = 6; // ground texture pixels per world unit

// seeded random so the city is the same on every visit
function rng(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// a river runs north–south through the city and opens into the bay; open sea along the south;
// a canal on each side and a reservoir in the north-west
const riverX = (y) => 150 + 9 * Math.sin(y / 22) + 4 * Math.sin(y / 9);
const riverHalf = (y) => (y < 92 ? 3 + 0.8 * Math.sin(y / 7) : 3 + (y - 92) * 0.2 + 1.2 * Math.sin(y / 6));
const coastY = (x) => 193 + 4 * Math.sin(x / 13) + 3 * Math.sin(x / 31);
const canalW = (y) => 72 + 3 * Math.sin(y / 9);
const canalE = (x) => 58 + (x - 196) * 0.16 + 3 * Math.sin(x / 10);
// the row terms (river, west canal) and column terms (coast, east canal) come in pre-computed,
// so the coast mask can reuse them across a whole row/column
function waterTest(x, y, coast, rx, rh, cw, ce) {
  if (y > coast) return true;
  if (Math.abs(x - rx) < rh) return true;
  if (y > 118 && Math.abs(x - cw) < 1.4) return true;
  if (x > 196 && Math.abs(y - ce) < 1.3) return true;
  const dx = x - 52;
  const dy = y - 48;
  const d2 = dx * dx + dy * dy;
  if (d2 >= 121) return false; // reservoir radius never exceeds 11
  return d2 < (9 + 2 * Math.sin(Math.atan2(dy, dx) * 3)) ** 2;
}
const isWater = (x, y) => waterTest(x, y, coastY(x), riverX(y), riverHalf(y), canalW(y), canalE(x));
const side = (x, y) => (x < riverX(y) ? 'w' : 'e');

function buildCity() {
  const rand = rng(2086);
  const towers = [
    { x: 198, y: 62, r: 20, h: 30 }, // Kessler Heights
    { x: 114, y: 94, r: 16, h: 16 }, // Harbor midtown
    { x: 224, y: 112, r: 12, h: 12 }, // Neon Mile
    { x: 262, y: 30, r: 16, h: 22 }, // Glasshouse
    { x: 108, y: 22, r: 14, h: 14 }, // Uptown
    { x: 36, y: 104, r: 12, h: 8 }, // Foundry Row
    { x: 212, y: -22, r: 18, h: 20 }, // Spire
    { x: 300, y: 120, r: 14, h: 10 }, // Saltmarsh edge
    { x: -6, y: 20, r: 14, h: 9 }, // Rustbelt
  ];
  const heightAt = (x, y) => {
    let h = 1.6 + rand() * 3.2;
    towers.forEach((t) => {
      const d2 = (x - t.x) ** 2 + (y - t.y) ** 2;
      h += t.h * Math.exp(-d2 / (2 * t.r * t.r)) * (0.45 + rand() * 0.8);
    });
    return h;
  };
  const districts = [
    { sd: 'w', o: [80, 78], ang: 0, span: [250, 350], cell: [9.5, 8.5] },
    { sd: 'e', o: [240, 90], ang: (20 * Math.PI) / 180, span: [330, 400], cell: [8.5, 10] },
  ];
  const buildings = [];
  const streets = [];
  districts.forEach((d) => {
    const cos = Math.cos(d.ang);
    const sin = Math.sin(d.ang);
    const toWorld = (u, v) => [d.o[0] + u * cos - v * sin, d.o[1] + u * sin + v * cos];
    const nx = Math.ceil(d.span[0] / d.cell[0]);
    const ny = Math.ceil(d.span[1] / d.cell[1]);
    const u0 = -(nx * d.cell[0]) / 2;
    const v0 = -(ny * d.cell[1]) / 2;
    // street centre lines (local frame → world), clipped to land later when drawn
    for (let i = 0; i <= nx; i++) streets.push({ a: toWorld(u0 + i * d.cell[0], v0), b: toWorld(u0 + i * d.cell[0], -v0), major: i % 3 === 0, sd: d.sd });
    for (let j = 0; j <= ny; j++) streets.push({ a: toWorld(u0, v0 + j * d.cell[1]), b: toWorld(-u0, v0 + j * d.cell[1]), major: j % 3 === 0, sd: d.sd });

    for (let i = 0; i < nx; i++) {
      for (let j = 0; j < ny; j++) {
        if (rand() < 0.07) continue; // plaza
        const gx = i % 3 === 0 ? 1.7 : 1.1; // avenues are wider
        const gy = j % 3 === 0 ? 1.7 : 1.1;
        const bu = u0 + i * d.cell[0] + gx;
        const bv = v0 + j * d.cell[1] + gy;
        const bw = d.cell[0] - gx - 1.1;
        const bh = d.cell[1] - gy - 1.1;
        // split the block into lots
        const sx = rand() < 0.6 ? 2 : 1;
        const sy = rand() < 0.6 ? 2 : 1;
        for (let a = 0; a < sx; a++) {
          for (let b = 0; b < sy; b++) {
            const lw = bw / sx;
            const lh = bh / sy;
            let u = bu + a * lw + 0.25;
            let v = bv + b * lh + 0.25;
            let w = lw - 0.5;
            let hh = lh - 0.5;
            const [cx, cy] = toWorld(u + w / 2, v + hh / 2);
            if (side(cx, cy) !== d.sd) continue;
            let h = heightAt(cx, cy);
            // tall lots become slimmer towers
            if (h > 12) {
              const k = 0.62 + rand() * 0.2;
              u += (w * (1 - k)) / 2;
              v += (hh * (1 - k)) / 2;
              w *= k;
              hh *= k;
            }
            const pts = [toWorld(u, v), toWorld(u + w, v), toWorld(u + w, v + hh), toWorld(u, v + hh)];
            if (pts.some(([x, y]) => x < X0 + 0.5 || y < Y0 + 0.5 || x > X1 - 0.5 || y > Y1 - 0.5 || isWater(x, y))) continue;
            const r = Math.max(...pts.map(([x, y]) => Math.hypot(x - cx, y - cy)));
            buildings.push({ pts, h, c: [cx, cy], r, hl: 0, tone: rand() });
          }
        }
      }
    }
  });
  return { buildings, streets };
}

/* ground texture: water, coast glow, land, streets, bridges — drawn once in world units */
function buildGround(streets) {
  const tw = W * TEX;
  const th = H * TEX;
  const land = document.createElement('canvas');
  land.width = tw;
  land.height = th;
  const lc = land.getContext('2d', { willReadFrequently: true });
  // sample the coast on a fine grid, upscale with smoothing, then re-sharpen the alpha → smooth antialiased shore
  const R = 3;
  const mask = document.createElement('canvas');
  mask.width = W * R;
  mask.height = H * R;
  const mc = mask.getContext('2d');
  const mw = W * R;
  const mh = H * R;
  const mImg = mc.createImageData(mw, mh);
  const mPx = new Uint32Array(mImg.data.buffer); // land = opaque white, water stays transparent
  const colX = new Float64Array(mw);
  const colCoast = new Float64Array(mw);
  const colCanal = new Float64Array(mw);
  for (let x = 0; x < mw; x++) {
    const wx = X0 + (x + 0.5) / R;
    colX[x] = wx;
    colCoast[x] = coastY(wx);
    colCanal[x] = canalE(wx);
  }
  for (let y = 0; y < mh; y++) {
    const wy = Y0 + (y + 0.5) / R;
    const rx = riverX(wy);
    const rh = riverHalf(wy);
    const cw = canalW(wy);
    const row = y * mw;
    for (let x = 0; x < mw; x++) {
      if (!waterTest(colX[x], wy, colCoast[x], rx, rh, cw, colCanal[x])) mPx[row + x] = 0xffffffff;
    }
  }
  mc.putImageData(mImg, 0, 0);
  lc.imageSmoothingEnabled = true;
  lc.imageSmoothingQuality = 'high';
  lc.filter = 'blur(3px)';
  lc.drawImage(mask, 0, 0, tw, th);
  lc.filter = 'none';
  const img = lc.getImageData(0, 0, tw, th);
  const px = img.data;
  for (let i = 3; i < px.length; i += 4) {
    const a = Math.min(1, Math.max(0, (px[i] - 112) / 32));
    px[i - 3] = 16;
    px[i - 2] = 19;
    px[i - 1] = 21;
    px[i] = a * 255;
  }
  lc.putImageData(img, 0, 0);
  // streets only on land
  lc.globalCompositeOperation = 'source-atop';
  lc.lineCap = 'round';
  streets.forEach((s) => {
    lc.strokeStyle = s.major ? 'rgba(46,242,208,0.26)' : 'rgba(46,242,208,0.1)';
    lc.lineWidth = s.major ? 1.4 * TEX * 0.18 : TEX * 0.12;
    lc.beginPath();
    lc.moveTo((s.a[0] - X0) * TEX, (s.a[1] - Y0) * TEX);
    lc.lineTo((s.b[0] - X0) * TEX, (s.b[1] - Y0) * TEX);
    lc.stroke();
  });
  lc.globalCompositeOperation = 'source-over';

  const tex = document.createElement('canvas');
  tex.width = tw;
  tex.height = th;
  const c = tex.getContext('2d');
  c.fillStyle = '#060708';
  c.fillRect(0, 0, tw, th);
  // water survey grid
  c.strokeStyle = 'rgba(232,234,230,0.035)';
  c.lineWidth = 1;
  for (let x = 0; x <= W; x += 10) {
    c.beginPath();
    c.moveTo(x * TEX, 0);
    c.lineTo(x * TEX, th);
    c.stroke();
  }
  for (let y = 0; y <= H; y += 10) {
    c.beginPath();
    c.moveTo(0, y * TEX);
    c.lineTo(tw, y * TEX);
    c.stroke();
  }
  c.translate(-X0 * TEX, -Y0 * TEX); // from here on: world coordinates × TEX
  // coast glow
  c.save();
  c.shadowColor = 'rgba(46,242,208,0.55)';
  c.shadowBlur = 14;
  c.drawImage(land, X0 * TEX, Y0 * TEX);
  c.restore();
  c.drawImage(land, X0 * TEX, Y0 * TEX);
  // bridges across the bay
  c.strokeStyle = 'rgba(232,234,230,0.32)';
  c.lineWidth = TEX * 0.35;
  [-62, -34, -6, 22, 52, 84, 112, 140, 166].forEach((y, i) => {
    const cx = riverX(y);
    const hw = riverHalf(y) + 2.5;
    const tilt = i % 2 ? 1 : -1;
    c.beginPath();
    c.moveTo((cx - hw) * TEX, (y - tilt) * TEX);
    c.lineTo((cx + hw) * TEX, (y + tilt) * TEX);
    c.stroke();
  });
  return tex;
}

/* ───────── page ───────── */
export function initMap() {
  const root = $('[data-mp]');
  if (!root) return;
  const stage = $('[data-mp-stage]', root);
  const canvas = $('[data-mp-canvas]', root);
  const ctx = canvas.getContext('2d');
  const pinsEl = $('[data-mp-pins]', root);
  const listEl = $('[data-mp-list]', root);
  const card = $('[data-mp-card]', root);
  const panel = $('[data-mp-panel]', root);

  const { buildings, streets } = buildCity();
  const ground = buildGround(streets);
  const cosA = Math.cos(VIEW_ANGLE);
  const sinA = Math.sin(VIEW_ANGLE);

  // view state: scale + screen offset of world origin
  const view = { s: 6, ox: 0, oy: 0, grow: reduceMotion ? 1 : 0 };
  let dpr = 1;
  let cw = 0;
  let ch = 0;

  const project = (x, y, z = 0) => {
    const xr = x * cosA - y * sinA;
    const yr = x * sinA + y * cosA;
    return [view.ox + xr * view.s, view.oy + (yr * TILT - z * LIFT) * view.s];
  };
  const depth = (x, y) => x * sinA + y * cosA;
  buildings.sort((a, b) => depth(...a.c) - depth(...b.c));

  // anchor each branch on the building closest to its spot
  BRANCHES.forEach((br) => {
    let best = null;
    let bd = Infinity;
    buildings.forEach((b) => {
      const d = (b.c[0] - br.at[0]) ** 2 + (b.c[1] - br.at[1]) ** 2;
      if (d < bd) {
        bd = d;
        best = b;
      }
    });
    br.b = best;
    best.branch = true;
    br.dist = buildings.map((b) => Math.hypot(b.c[0] - best.c[0], b.c[1] - best.c[1]));
  });
  const START = [162, 116]; // the camera opens over the middle of the branch network
  const growOrder = buildings.map((b) => Math.min(1, Math.hypot(b.c[0] - START[0], b.c[1] - START[1]) / 150));

  /* ── draw ── */
  let raf = 0;
  const request = () => {
    if (!raf) raf = requestAnimationFrame(draw);
  };
  function draw() {
    raf = 0;
    clampView(view);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#060708';
    ctx.fillRect(0, 0, cw, ch);
    // ground: an affine map of the texture
    const s = view.s / TEX;
    ctx.setTransform(dpr * s * cosA, dpr * s * sinA * TILT, -dpr * s * sinA, dpr * s * cosA * TILT, dpr * view.ox, dpr * view.oy);
    ctx.drawImage(ground, X0 * TEX, Y0 * TEX);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const floors = new Path2D();
    const margin = 60;
    for (let i = 0; i < buildings.length; i++) {
      const b = buildings[i];
      const g = Math.min(1, Math.max(0, (view.grow * 1.6 - growOrder[i]) / 0.6));
      if (g <= 0) continue;
      const h = b.h * (1 - (1 - g) ** 3);
      // quick reject before projecting every corner
      const [qx, qy] = project(b.c[0], b.c[1]);
      const rr = b.r * view.s;
      if (qx + rr < -margin || qx - rr > cw + margin || qy + rr < -margin || qy - rr - h * LIFT * view.s > ch + margin) continue;
      const base = b.pts.map(([x, y]) => project(x, y));
      const top = b.pts.map(([x, y]) => project(x, y, h));
      // cull off-screen
      let minx = Infinity;
      let maxx = -Infinity;
      let miny = Infinity;
      let maxy = -Infinity;
      for (const [x, y] of base.concat(top)) {
        if (x < minx) minx = x;
        if (x > maxx) maxx = x;
        if (y < miny) miny = y;
        if (y > maxy) maxy = y;
      }
      if (maxx < -margin || minx > cw + margin || maxy < -margin || miny > ch + margin) continue;

      const hl = b.hl;
      // side faces that look at the camera
      for (let k = 0; k < 4; k++) {
        const a0 = base[k];
        const a1 = base[(k + 1) % 4];
        const nx = a1[1] - a0[1];
        const ny = -(a1[0] - a0[0]);
        if (ny <= 0) continue;
        const lit = nx < 0 ? 1 : 0;
        const l = 13 + lit * 6 + b.tone * 4;
        ctx.fillStyle = hl > 0.01 ? mix(l, hl, 0.16) : `rgb(${l},${l + 2},${l + 3})`;
        ctx.beginPath();
        ctx.moveTo(a0[0], a0[1]);
        ctx.lineTo(a1[0], a1[1]);
        ctx.lineTo(top[(k + 1) % 4][0], top[(k + 1) % 4][1]);
        ctx.lineTo(top[k][0], top[k][1]);
        ctx.closePath();
        ctx.fill();
        // floor lines on taller blocks
        if (h > 5 && view.s > 4) {
          const t0 = top[k];
          const t1 = top[(k + 1) % 4];
          for (let f = 3; f < h; f += 3) {
            const q = f / h;
            floors.moveTo(a0[0] + (t0[0] - a0[0]) * q, a0[1] + (t0[1] - a0[1]) * q);
            floors.lineTo(a1[0] + (t1[0] - a1[0]) * q, a1[1] + (t1[1] - a1[1]) * q);
          }
        }
      }
      // roof
      const l = 24 + Math.min(20, h * 0.9) + b.tone * 5;
      ctx.fillStyle = hl > 0.01 ? mix(l, hl, 0.42) : `rgb(${l},${l + 3},${l + 4})`;
      ctx.beginPath();
      ctx.moveTo(top[0][0], top[0][1]);
      for (let k = 1; k < 4; k++) ctx.lineTo(top[k][0], top[k][1]);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = hl > 0.01 ? `rgba(${tint[0]},${tint[1]},${tint[2]},${0.1 + hl * 0.7})` : 'rgba(232,234,230,0.08)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.stroke(floors);
    placeOverlays();
  }
  // grey → accent blend for the highlighted district
  const TINT = { flagship: [230, 255, 46], clinic: [230, 255, 46], night: [46, 242, 208], popup: [255, 46, 77] };
  let tint = TINT.flagship;
  const mix = (l, k, amt) => {
    const t = k * amt;
    return `rgb(${Math.round(l + (tint[0] - l) * t)},${Math.round(l + 2 + (tint[1] - l) * t)},${Math.round(l + 3 + (tint[2] - l) * t)})`;
  };

  /* ── overlays: pins + district names ── */
  pinsEl.innerHTML =
    DISTRICTS.map((d) => `<span class="mp-district${d.water ? ' mp-district--water' : ''}" aria-hidden="true">${d.name}</span>`).join('') +
    BRANCHES.map(
      (br, i) => `
      <button class="mp-pin mp-pin--${br.type}" type="button" data-pin="${i}" aria-label="${br.name}, ${TYPES[br.type]}">
        <span class="mp-pin__ring" aria-hidden="true"></span>
        <span class="mp-pin__stem" aria-hidden="true"></span>
        <span class="mp-pin__head" aria-hidden="true" data-cursor-box><i></i></span>
        <span class="mp-pin__label mono"><b>${br.code}</b><span>${br.name}</span></span>
      </button>`
    ).join('');
  const districtEls = $$('.mp-district', pinsEl);
  const pinEls = $$('.mp-pin', pinsEl);

  function placeOverlays() {
    DISTRICTS.forEach((d, i) => {
      const [x, y] = project(...d.at);
      districtEls[i].style.translate = `${x}px ${y}px`;
    });
    BRANCHES.forEach((br, i) => {
      const [gx, gy] = project(...br.b.c);
      const [, ty] = project(...br.b.c, br.b.h * Math.min(1, view.grow));
      const el = pinEls[i];
      el.style.translate = `${gx}px ${gy}px`;
      el.style.setProperty('--stem', `${gy - ty + 34}px`);
      el.style.setProperty('--ring', `${view.s * 7}px`);
    });
  }

  /* ── panel ── */
  const isOpen = (br, now = new Date()) => {
    const [o, c] = br.hours;
    if (c - o >= 24) return true;
    const h = now.getHours() + now.getMinutes() / 60;
    return c > o ? h >= o && h < c : h >= o || h < c;
  };
  const hoursText = ([o, c]) => (c - o >= 24 ? '24 / 7' : `${pad(o)}:00 — ${pad(c % 24)}:00`);

  listEl.innerHTML = BRANCHES.map(
    (br, i) => `
    <li>
      <button class="mp-row" type="button" data-pick="${i}" aria-pressed="false">
        <span class="mp-row__code mono">${br.code}</span>
        <span class="mp-row__name">${br.name}</span>
        <span class="mp-row__type mono">${TYPES[br.type]}</span>
        <i class="mp-row__dot${isOpen(br) ? ' is-open' : ''}" aria-hidden="true"></i>
      </button>
    </li>`
  ).join('');
  const openCount = BRANCHES.filter((b) => isOpen(b)).length;
  $$('[data-mp-open]', root).forEach((el) => (el.textContent = `${openCount} / ${BRANCHES.length}`));

  /* phones: the panel folds into a drop-down bar under the header; the map keeps the whole screen */
  const dropMQ = matchMedia('(max-width: 900px)');
  panel.insertAdjacentHTML(
    'afterbegin',
    `<button class="mp__drop" type="button" aria-expanded="false" aria-controls="mp-panel-body">
       <span class="mp__drop-code mono" data-drop-code></span>
       <span class="mp__drop-name" data-drop-name></span>
       <span class="mp__drop-state mono" data-drop-state></span>
       <i class="mp__drop-chev" aria-hidden="true"></i>
     </button>`
  );
  const drop = $('.mp__drop', panel);
  let dropOpen = false;
  const setDrop = (v) => {
    if (v === dropOpen) return;
    dropOpen = v;
    panel.classList.toggle('is-open', v);
    drop.setAttribute('aria-expanded', String(v));
    if (v) panel.scrollTop = 0;
  };
  drop.addEventListener('click', () => setDrop(!dropOpen));
  dropMQ.addEventListener('change', () => setDrop(false));
  addEventListener('keydown', (e) => e.key === 'Escape' && setDrop(false));
  // a tap on the map folds the panel back up
  stage.addEventListener('pointerdown', (e) => dropMQ.matches && !panel.contains(e.target) && setDrop(false));

  let current = -1;
  function select(i, fly = true) {
    if (i === current) return;
    current = i;
    const br = BRANCHES[i];
    $$('[data-pick]', listEl).forEach((b) => b.setAttribute('aria-pressed', b.dataset.pick === String(i)));
    pinEls.forEach((p, k) => p.classList.toggle('is-active', k === i));
    const open = isOpen(br);
    $('[data-drop-code]', panel).textContent = br.code;
    $('[data-drop-name]', panel).textContent = br.name;
    const st = $('[data-drop-state]', panel);
    st.textContent = open ? 'Open' : 'Closed';
    st.classList.toggle('is-open', open);
    if (!reduceMotion && fly && dropMQ.matches && !dropOpen) {
      gsap.fromTo(drop, { '--flash': 1 }, { '--flash': 0, duration: 0.9, ease: 'power2.out' });
      gsap.from($$('[data-drop-code], [data-drop-name], [data-drop-state]', panel), { opacity: 0, y: 6, duration: 0.35, stagger: 0.04 });
    }
    card.innerHTML = `
      <header class="mp-card__head">
        <p class="mp-card__code mono">${br.code} // ${br.district}</p>
        <span class="mp-card__type mono mp-card__type--${br.type}">${TYPES[br.type]}</span>
      </header>
      <h2 class="mp-card__name" data-card-name>${br.name}</h2>
      <p class="mp-card__addr">${br.address}</p>
      <dl class="mp-card__info mono">
        <div><dt>Hours</dt><dd>${hoursText(br.hours)} <b class="${open ? 'is-open' : 'is-closed'}">${open ? 'Open now' : 'Closed'}</b></dd></div>
        <div><dt>Line</dt><dd>${br.line}</dd></div>
        <div><dt>On duty</dt><dd>${br.ripper}</dd></div>
        <div><dt>Chairs // queue</dt><dd>${br.chairs} // ${br.queue}</dd></div>
      </dl>
      <p class="mp-card__spec">${br.spec}</p>
      <div class="mp-card__ctas">
        <a class="btn btn--primary btn--sm chamfer" href="/#reserve"><span class="btn__label">Reserve here</span></a>
        <a class="btn btn--ghost btn--sm chamfer" href="/line/"><span class="btn__stripes"></span><span class="btn__label">Open line</span></a>
      </div>`;
    // district glow follows the selection, in the pin's colour
    tint = TINT[br.type];
    buildings.forEach((b, k) => {
      const d = br.dist[k];
      b.target = d < 16 ? (1 - d / 16) ** 1.4 : 0;
    });
    const hl = { t: 0 };
    const from = buildings.map((b) => b.hl);
    gsap.to(hl, {
      t: 1,
      duration: reduceMotion ? 0 : 0.6,
      ease: 'power2.out',
      overwrite: true,
      onUpdate: () => {
        buildings.forEach((b, k) => (b.hl = from[k] + (b.target - from[k]) * hl.t));
        request();
      },
    });
    if (!reduceMotion) {
      gsap.from($$('.mp-card__head, .mp-card__addr, .mp-card__info > div, .mp-card__spec, .mp-card__ctas', card), { opacity: 0, y: 10, duration: 0.4, stagger: 0.04 });
      gsap.to($('[data-card-name]', card), { duration: 0.6, scrambleText: { text: br.name, chars: GLYPHS, speed: 1 } });
    }
    if (fly) flyTo(br);
  }

  /* ── camera ── */
  const focusX = () => {
    const pr = panel.getBoundingClientRect();
    const sr = stage.getBoundingClientRect();
    const side = !dropMQ.matches && pr.top < sr.bottom - 10 && getComputedStyle(panel).position === 'absolute' ? pr.right - sr.left : 0;
    return side + (cw - side) / 2;
  };
  // smallest scale at which the whole screen still fits inside the world
  const EDGE = 3;
  let minS = 6;
  const computeMin = () => {
    const ac = Math.abs(cosA);
    const as = Math.abs(sinA);
    minS = Math.max((cw * ac + (ch / TILT) * as) / (W - 2 * EDGE), (cw * as + (ch / TILT) * ac) / (H - 2 * EDGE));
  };
  const clampS = (s) => Math.min(minS * 4.5, Math.max(minS, s));
  // inverse-project the screen corners and push the view back if any of them leaves the world
  function clampView(v) {
    v.s = clampS(v.s);
    let x0 = Infinity;
    let x1 = -Infinity;
    let y0 = Infinity;
    let y1 = -Infinity;
    for (const [px, py] of [[0, 0], [cw, 0], [0, ch], [cw, ch]]) {
      const xr = (px - v.ox) / v.s;
      const yr = (py - v.oy) / (v.s * TILT);
      const x = xr * cosA + yr * sinA;
      const y = -xr * sinA + yr * cosA;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
    const dx = x0 < X0 + EDGE ? X0 + EDGE - x0 : x1 > X1 - EDGE ? X1 - EDGE - x1 : 0;
    const dy = y0 < Y0 + EDGE ? Y0 + EDGE - y0 : y1 > Y1 - EDGE ? Y1 - EDGE - y1 : 0;
    if (!dx && !dy) return v;
    v.ox -= (dx * cosA - dy * sinA) * v.s;
    v.oy -= (dx * sinA + dy * cosA) * TILT * v.s;
    return v;
  }
  // view that puts world point (x, y, z) at screen point (sx, sy)
  const lookAt = (x, y, z, s, sx, sy) => {
    const xr = x * cosA - y * sinA;
    const yr = x * sinA + y * cosA;
    return clampView({ s, ox: sx - xr * s, oy: sy - (yr * TILT - z * LIFT) * s });
  };
  const homeView = () => lookAt(START[0], START[1], 0, clampS(minS * (cw < 700 ? 1 : 1.02)), focusX(), ch * 0.6);
  function zoomAt(px, py, s) {
    s = clampS(s);
    const k = s / view.s;
    view.ox = px - (px - view.ox) * k;
    view.oy = py - (py - view.oy) * k;
    view.s = s;
    request();
  }
  function flyTo(br) {
    const t = lookAt(br.b.c[0], br.b.c[1], br.b.h * 0.55, clampS(Math.max(view.s, minS * (br.b.h > 14 ? 1.5 : 1.9))), focusX(), ch * 0.6);
    gsap.to(view, { ...t, duration: reduceMotion ? 0 : 1.2, ease: 'power3.inOut', overwrite: 'auto', onUpdate: request });
  }
  function resetView() {
    gsap.to(view, { ...homeView(), duration: reduceMotion ? 0 : 1, ease: 'power3.inOut', overwrite: 'auto', onUpdate: request });
  }

  function resize() {
    const r = stage.getBoundingClientRect();
    // a height-only change is the mobile address bar sliding: keep the user's pan / zoom
    const reframe = r.width !== cw;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    cw = r.width;
    ch = r.height;
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);
    computeMin();
    if (reframe) Object.assign(view, homeView());
    else view.s = clampS(view.s);
    request();
  }
  resize();
  let rt;
  window.addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(resize, 120);
  });

  /* ── input: drag, wheel, pinch, keys ── */
  const pointers = new Map();
  let pinch = 0;
  let moved = 0;
  canvas.addEventListener('pointerdown', (e) => {
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {}
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    gsap.killTweensOf(view, 's,ox,oy');
    stage.classList.add('is-dragging');
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId)) return;
    const prev = pointers.get(e.pointerId);
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      const r = canvas.getBoundingClientRect();
      if (pinch) zoomAt((a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top, view.s * (d / pinch));
      pinch = d;
      return;
    }
    const dx = e.clientX - prev[0];
    const dy = e.clientY - prev[1];
    moved += Math.abs(dx) + Math.abs(dy);
    view.ox += dx;
    view.oy += dy;
    request();
  });
  const up = (e) => {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinch = 0;
    if (!pointers.size) stage.classList.remove('is-dragging');
  };
  canvas.addEventListener('pointerup', (e) => {
    // a click (not a drag) close to a pin selects it — the diamond is small, the city is busy
    if (moved < 6 && pointers.size === 1) {
      let best = -1;
      let bd = 44;
      pinEls.forEach((p, k) => {
        if (p.classList.contains('is-off')) return;
        const r = $('.mp-pin__head', p).getBoundingClientRect();
        const d = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
        if (d < bd) {
          bd = d;
          best = k;
        }
      });
      if (best >= 0) select(best);
    }
    up(e);
  });
  canvas.addEventListener('pointercancel', up);
  // any press on the stage starts a fresh gesture (pins sit above the canvas)
  stage.addEventListener('pointerdown', () => (moved = 0), true);

  // wheel always zooms the map (the page itself does not scroll on desktop)
  stage.addEventListener(
    'wheel',
    (e) => {
      if (e.target.closest('[data-mp-panel]')) return;
      const r = stage.getBoundingClientRect();
      if (r.top < -4) return;
      e.preventDefault();
      e.stopPropagation();
      gsap.killTweensOf(view, 's,ox,oy');
      zoomAt(e.clientX - r.left, e.clientY - r.top, view.s * Math.exp(-e.deltaY * 0.0016));
    },
    { passive: false }
  );

  $$('[data-zoom]', root).forEach((b) =>
    b.addEventListener('click', () => {
      const k = Number(b.dataset.zoom);
      const from = view.s;
      const o = { s: from };
      gsap.to(o, { s: clampS(from * k), duration: 0.4, ease: 'power2.out', onUpdate: () => zoomAt(focusX(), ch / 2, o.s) });
    })
  );
  $('[data-reset]', root)?.addEventListener('click', resetView);
  window.addEventListener('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; // Ctrl+R is the browser's reload, not ours
    if (e.target.closest?.('input, textarea, select, [contenteditable]')) return;
    if (e.code === 'KeyR') resetView();
  });

  listEl.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pick]');
    if (!b) return;
    select(Number(b.dataset.pick));
  });
  pinsEl.addEventListener('click', (e) => {
    const p = e.target.closest('[data-pin]');
    if (p && moved < 6) select(Number(p.dataset.pin));
  });

  // filters
  $$('[data-filter]', root).forEach((f) =>
    f.addEventListener('click', () => {
      const t = f.dataset.filter;
      $$('[data-filter]', root).forEach((x) => x.setAttribute('aria-pressed', x === f));
      BRANCHES.forEach((br, i) => {
        const on = t === 'all' || br.type === t;
        pinEls[i].classList.toggle('is-off', !on);
        $(`[data-pick="${i}"]`, listEl).closest('li').classList.toggle('is-off', !on);
      });
      const firstOn = BRANCHES.findIndex((br) => t === 'all' || br.type === t);
      if (firstOn >= 0 && !(t === 'all' || BRANCHES[current].type === t)) select(firstOn);
    })
  );

  // HUD clock
  startClock($('[data-mp-clock]', root), hms);

  /* ── intro: the city rises from the ground, pins drop in ── */
  select(0, false);
  if (reduceMotion) {
    request();
    return;
  }
  gsap.set(pinEls, { opacity: 0 });
  gsap.set(districtEls, { opacity: 0 });
  gsap.from(panel, { x: -30, opacity: 0, duration: 0.9, ease: 'power3.out', delay: 0.2 });
  gsap.from($$('.mp__hud > *, .mp__bar > *', root), { opacity: 0, y: 10, duration: 0.6, stagger: 0.05, delay: 0.5 });
  gsap.to(view, { grow: 1, duration: 2.2, ease: 'power2.out', delay: 0.15, onUpdate: request });
  gsap.to(districtEls, { opacity: 1, duration: 1, stagger: 0.08, delay: 1 });
  // pins are positioned with the `translate` property, so the drop runs on a custom property instead of transforms
  gsap.fromTo(pinEls, { opacity: 0, '--drop': '-24px' }, { opacity: 1, '--drop': '0px', duration: 0.6, stagger: 0.1, ease: 'back.out(2)', delay: 1.5 });
}
