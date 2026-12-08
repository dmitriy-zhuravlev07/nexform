// Single source of truth for the implant line-up (used by the Cyberware map, Vault and implant pages).
// spot = hotspot on body-holo.webp in fractions of the image (x, y).
// stats are 0..1: reflex boost, power output, rejection risk.
export const STAT_LABELS = { reflex: 'Reflex boost', power: 'Output', risk: 'Rejection risk' };

// Vault extras: filter group and hard specs (numbers, so the compare table can pick the best).
// install = minutes, weight = kg, draw = watts, warranty = months.
// Every line ships in three tiers; the landing shows the Core version of each.
export const TIERS = { lite: 'Lite', core: 'Core', apex: 'Apex' };
export const GROUPS = [
  ['all', 'All'],
  ['neural', 'Neural'],
  ['ocular', 'Ocular'],
  ['arms', 'Arms'],
  ['circulatory', 'Circulatory'],
  ['skin', 'Skin'],
  ['legs', 'Legs'],
];
export const SPEC_LABELS = { install: 'Install', weight: 'Weight', draw: 'Power draw', warranty: 'Warranty' };

export const IMPLANTS = [
  {
    id: 'synapse',
    group: 'neural', specs: { install: 90, weight: 0.08, draw: 6, warranty: 24 },
    mk: 'Mk.II',
    code: 'NXF-SYN-X',
    price: 18400,
    name: 'SYNAPSE//X',
    system: 'Neural',
    slot: 'Frontal cortex',
    side: 'left',
    spot: [0.5, 0.035],
    img: '/assets/img/implant-synapse.webp',
    line: 'Reflex bus. Thinks at wire speed, talks straight to the net.',
    stats: { reflex: 0.92, power: 0.48, risk: 0.4 },
  },
  {
    id: 'oculus',
    group: 'ocular', specs: { install: 40, weight: 0.03, draw: 3, warranty: 18 },
    mk: 'Mk.VII',
    code: 'NXF-OCU-7',
    price: 9800,
    name: 'OCULUS-7',
    system: 'Ocular',
    slot: 'Optic nerve',
    side: 'left',
    spot: [0.474, 0.072],
    img: '/assets/img/implant-oculus.webp',
    line: '40× zoom, thermal, low-light. Sees what the city hides.',
    stats: { reflex: 0.64, power: 0.32, risk: 0.22 },
  },
  {
    id: 'helix',
    group: 'arms', specs: { install: 180, weight: 2.4, draw: 18, warranty: 36 },
    mk: 'Mk.III',
    code: 'NXF-HLX-3',
    price: 24900,
    cardImg: '/assets/img/hero-arm-vertical.webp',
    name: 'HELIX ARM Mk.III',
    system: 'Skeletal // arms',
    slot: 'Right arm',
    side: 'left',
    spot: [0.305, 0.31],
    img: '/assets/img/implant-helix.webp',
    line: '2.4 kN grip. Feels a heartbeat through a steel door.',
    stats: { reflex: 0.7, power: 0.95, risk: 0.55 },
  },
  {
    id: 'pulse',
    group: 'circulatory', specs: { install: 240, weight: 0.31, draw: 11, warranty: 60 },
    mk: 'Mk.I',
    code: 'NXF-PLS-1',
    price: 21500,
    name: 'PULSE CORE',
    system: 'Circulatory',
    slot: 'Heart',
    side: 'right',
    spot: [0.52, 0.238],
    img: '/assets/img/implant-pulse.webp',
    line: 'Turbine heart. Never skips, never stops, never asks.',
    stats: { reflex: 0.4, power: 0.78, risk: 0.68 },
  },
  {
    id: 'derma',
    group: 'skin', specs: { install: 120, weight: 1.6, draw: 2, warranty: 12 },
    mk: 'Mk.IV',
    code: 'NXF-DRM-4',
    price: 7600,
    name: 'DERMA SHELL',
    system: 'Integumentary',
    slot: 'Skin weave',
    side: 'right',
    spot: [0.665, 0.33],
    img: '/assets/img/implant-derma.webp',
    line: 'Graphite-weave skin. Shrugs off 9mm and bad weather.',
    stats: { reflex: 0.3, power: 0.62, risk: 0.18 },
  },
  {
    id: 'stride',
    group: 'legs', specs: { install: 150, weight: 1.9, draw: 14, warranty: 36 },
    mk: 'Mk.II',
    code: 'NXF-STR-X',
    price: 16200,
    name: 'STRIDE-X',
    system: 'Skeletal // legs',
    slot: 'Knee & shin',
    side: 'right',
    spot: [0.574, 0.632],
    img: '/assets/img/implant-stride.webp',
    line: 'Hydraulic stride. Six-meter vertical, silent landing.',
    stats: { reflex: 0.75, power: 0.84, risk: 0.36 },
  },
];

// Lite and Apex versions of every line. Renders: public/assets/img/implant-<id>-<tier>.webp
// (generated on transparent background, originals in src-assets/originals).
const VARIANTS = {
  synapse: {
    lite: {
      name: 'SYNAPSE//LINK', mk: 'Mk.I', code: 'NXF-SYN-L', price: 9900,
      line: 'Entry neural bus. Faster reflexes, nothing rewired that you would miss.',
      stats: { reflex: 0.68, power: 0.3, risk: 0.18 }, specs: { install: 45, weight: 0.04, draw: 3, warranty: 12 },
    },
    apex: {
      name: 'SYNAPSE//OMNI', mk: 'Mk.III', code: 'NXF-SYN-O', price: 38600,
      line: 'Full cortex mesh. Three thought threads and a firewall, all at once.',
      stats: { reflex: 0.99, power: 0.66, risk: 0.62 }, specs: { install: 240, weight: 0.14, draw: 11, warranty: 36 },
    },
  },
  oculus: {
    lite: {
      name: 'OCULUS-3', mk: 'Mk.III', code: 'NXF-OCU-3', price: 4900,
      line: 'Night vision and 8× zoom. Street-legal, street-cheap.',
      stats: { reflex: 0.46, power: 0.2, risk: 0.1 }, specs: { install: 25, weight: 0.02, draw: 1.5, warranty: 12 },
    },
    apex: {
      name: 'OCULUS-9 SPECTRA', mk: 'Mk.IX', code: 'NXF-OCU-9', price: 17900,
      line: 'Full-spectrum sight: thermal, X-band, lip-reading overlay.',
      stats: { reflex: 0.82, power: 0.5, risk: 0.38 }, specs: { install: 75, weight: 0.04, draw: 5, warranty: 30 },
    },
  },
  helix: {
    lite: {
      name: 'HELIX FLEX', mk: 'Mk.II', code: 'NXF-HLX-2', price: 12900,
      line: 'Light-duty arm. Precise, quiet, will not crush the coffee cup.',
      stats: { reflex: 0.62, power: 0.6, risk: 0.3 }, specs: { install: 120, weight: 1.6, draw: 9, warranty: 24 },
    },
    apex: {
      name: 'HELIX TITAN', mk: 'Mk.IV', code: 'NXF-HLX-4', price: 46500,
      line: '6 kN grip, monoblade-ready forearm, servo reflex loop.',
      stats: { reflex: 0.86, power: 0.99, risk: 0.78 }, specs: { install: 300, weight: 3.1, draw: 28, warranty: 48 },
    },
  },
  pulse: {
    lite: {
      name: 'PULSE AUX', mk: 'Mk.0', code: 'NXF-PLS-0', price: 11200,
      line: 'Assist pump. Keeps your own heart and lends it a hand.',
      stats: { reflex: 0.28, power: 0.52, risk: 0.34 }, specs: { install: 150, weight: 0.18, draw: 6, warranty: 48 },
    },
    apex: {
      name: 'PULSE OVERDRIVE', mk: 'Mk.II', code: 'NXF-PLS-2', price: 39800,
      line: 'Twin-turbine heart with combat boost. Sleep becomes optional.',
      stats: { reflex: 0.58, power: 0.96, risk: 0.82 }, specs: { install: 330, weight: 0.42, draw: 19, warranty: 72 },
    },
  },
  derma: {
    lite: {
      name: 'DERMA MESH', mk: 'Mk.II', code: 'NXF-DRM-2', price: 3900,
      line: 'Subdermal mesh. Stops knives, not bullets. Nobody sees it.',
      stats: { reflex: 0.22, power: 0.38, risk: 0.08 }, specs: { install: 60, weight: 0.7, draw: 1, warranty: 12 },
    },
    apex: {
      name: 'DERMA AEGIS', mk: 'Mk.V', code: 'NXF-DRM-5', price: 19800,
      line: 'Reactive plating. Hardens on impact, cools on command.',
      stats: { reflex: 0.44, power: 0.88, risk: 0.4 }, specs: { install: 210, weight: 2.6, draw: 7, warranty: 24 },
    },
  },
  stride: {
    lite: {
      name: 'STRIDE-S', mk: 'Mk.I', code: 'NXF-STR-S', price: 8400,
      line: 'Commuter legs. Never tired, never late, never loud.',
      stats: { reflex: 0.58, power: 0.6, risk: 0.2 }, specs: { install: 90, weight: 1.3, draw: 8, warranty: 24 },
    },
    apex: {
      name: 'STRIDE-XR', mk: 'Mk.III', code: 'NXF-STR-R', price: 33400,
      line: 'Ten-meter vertical, 70 km/h sprint, shock-sink landing.',
      stats: { reflex: 0.92, power: 0.97, risk: 0.58 }, specs: { install: 240, weight: 2.5, draw: 22, warranty: 48 },
    },
  },
};

// Full Vault inventory: lite → core → apex for every line (18 items).
const cut = (id) => `/assets/img/implant-${id}-cut.webp`;
export const VAULT = IMPLANTS.flatMap((core) => {
  const base = { family: core.id, group: core.group, system: core.system, slot: core.slot };
  const variant = (tier, v) => ({
    ...base, ...v, tier, id: `${core.id}-${tier}`,
    img: `/assets/img/implant-${core.id}-${tier}.webp`,
  });
  return [
    variant('lite', VARIANTS[core.id].lite),
    { ...core, ...base, tier: 'core', img: cut(core.id) },
    variant('apex', VARIANTS[core.id].apex),
  ];
});

// id → implant; a Map, so ids like "__proto__" or "toString" from the URL find nothing
export const VAULT_BY_ID = new Map(VAULT.map((imp) => [imp.id, imp]));

// What is inside each line — shown on the implant spec sheet. [part, spec, note]
export const PARTS = {
  synapse: [
    ['Cortex lattice', 'Ti-ceramic // 1 024 contacts', 'Rests on the frontal lobe and reads intent 40 ms before you do.'],
    ['Signal core', 'Sapphire-sealed ASIC', 'Turns neural noise into clean commands. Runs cool, runs quiet.'],
    ['Net bridge', 'Optical // 12 Tb/s', 'A straight line to the net, with the firewall burned into the silicon.'],
    ['Bio-anchor', 'Graphene mesh', 'Lets the bone grow into the mount. Nothing shifts, nothing itches.'],
  ],
  oculus: [
    ['Lens stack', 'Sapphire // 9 elements', 'Zoom, low-light and thermal on one optical axis.'],
    ['Iris shutter', 'Micro-servo // 0.4 ms', 'Closes on a flashbang before your brain even sees it.'],
    ['Optic splice', 'Fiber // 2 leads', 'Fused to the optic nerve. Your brain thinks it was born this way.'],
    ['HUD layer', 'Retinal projector', 'Overlays range, heat and faces. Opt-in, never ads.'],
  ],
  helix: [
    ['Servo bundle', '42 actuators', 'Carbon-fiber muscle that pulls 2.4 kN and still holds an egg.'],
    ['Tactile skin', 'Graphite pads // 4 000 taxels', 'Feels pulse, texture and heat — and feels it first.'],
    ['Wrist hydraulics', 'Twin pistons', 'Torque on demand, silence the rest of the time.'],
    ['Neural splice', 'Brachial plexus', 'Wired to the nerves you already have. No relearning your hands.'],
  ],
  pulse: [
    ['Turbine rotor', 'Mag-lev // zero wear', 'Continuous flow. There is no beat to skip.'],
    ['Gear train', 'Titanium // 212 parts', 'Watch-grade. Fails safe, fails slow, never fails quietly.'],
    ['Bio-ports', 'Braided Ti-silk', 'Sutured to the aorta and sealed for life.'],
    ['Charge coil', 'Induction // 11 W', 'Tops itself up through the skin while you sleep.'],
  ],
  derma: [
    ['Hex plates', 'Graphite composite', 'Spread one impact across the whole sleeve.'],
    ['Weave layer', 'Ballistic fiber', 'Catches whatever gets past the plates.'],
    ['Thermal mesh', 'Micro-channels', 'Pulls heat away, so the armor never cooks you.'],
    ['Skin bond', 'Dermal polymer', 'Breathes, sweats and heals around the seams.'],
  ],
  stride: [
    ['Shin strut', 'Titanium-carbon', 'A six-meter drop, zero drama.'],
    ['Knee hydraulics', '2 pistons // 14 W', 'Stores landing energy and gives it back on the next step.'],
    ['Foot array', 'Articulated toes', 'Grips wet steel, stays silent on gravel.'],
    ['Balance loop', 'Gyro + inner-ear link', 'Catches a stumble before you notice it.'],
  ],
};
// neural sync after install, hours, per tier
export const SYNC_H = { lite: 48, core: 72, apex: 96 };

// Street logs — beta testers' intercepted feeds (images: public/assets/img/log-0X.webp, 4:5).
export const LOGS = [
  {
    id: 'BD-0412',
    img: '/assets/img/log-01.webp',
    handle: 'KESTREL',
    role: 'Night courier',
    implant: 'OCULUS-7',
    day: 41,
    district: 'Neon Docks',
    channel: 'CH-07 // 88.4 MHz',
    duration: '00:42',
    sync: 98.2,
    verdict: 'Hell yes',
    quote:
      'First night with the Oculus I read a vending machine serial from across the docks. Second night I stopped needing streetlights.',
  },
  {
    id: 'BD-0519',
    img: '/assets/img/log-02.webp',
    handle: 'OLD MARLOW',
    role: 'Dock welder, retired',
    implant: 'HELIX ARM Mk.III',
    day: 118,
    district: 'Rust Mile',
    channel: 'CH-12 // 91.7 MHz',
    duration: '01:16',
    sync: 94.6,
    verdict: 'Already did',
    quote:
      'Forty years of welding ate my right hand. Helix gave it back with interest. Shook my grandson’s hand last week — it knows gentle. Nobody tells you that part.',
  },
  {
    id: 'BD-0633',
    img: '/assets/img/log-03.webp',
    handle: 'JUNO-9',
    role: 'Data runner',
    implant: 'SYNAPSE//X',
    day: 63,
    district: 'Lower Spire',
    channel: 'CH-03 // 77.0 MHz',
    duration: '00:58',
    sync: 99.1,
    verdict: 'Twice over',
    quote:
      'I route traffic in my head now. Drones look slow. Cops look slow. Honestly, everything looks slow — I just wait for the world to catch up.',
  },
  {
    id: 'BD-0701',
    img: '/assets/img/log-04.webp',
    handle: 'TANK',
    role: 'Private security',
    implant: 'DERMA SHELL',
    day: 87,
    district: 'Glasshouse',
    channel: 'CH-21 // 104.2 MHz',
    duration: '00:37',
    sync: 96.8,
    verdict: 'Yes. Armored',
    quote:
      'Took two rounds outside the Glasshouse. Bruised my pride, not my ribs. Client didn’t even spill his drink.',
  },
];
