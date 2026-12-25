import '@fontsource/big-shoulders-display/latin-700';
import '@fontsource/big-shoulders-display/latin-800';
import '@fontsource/big-shoulders-display/latin-900';
import '@fontsource/rajdhani/latin-500.css';
import '@fontsource/rajdhani/latin-600.css';
import '@fontsource/rajdhani/latin-700.css';
import '@fontsource/jetbrains-mono/latin-400.css';
import '@fontsource/jetbrains-mono/latin-500.css';

import '../css/tokens.css';
import '../css/base.css';
import '../css/components.css';
import '../css/effects.css';
import '../css/home.css';
import '../css/cyberware.css';
import '../css/lineup.css';
import '../css/protocol.css';
import '../css/logs.css';
import '../css/fineprint.css';
import '../css/reserve.css';
import '../css/footer.css';
import '../css/vault.css';
import '../css/implant.css';
import '../css/lab.css';
import '../css/map.css';
import '../css/text.css';
import '../css/transit.css';
import '../css/notfound.css';
import '../css/press.css'; // last: pressed states win over hover / selected ones

import { initScroll } from './scroll.js';
import { initTransit } from './transit.js';
import { initHeader } from './header.js';
import { initCursor } from './cursor.js';
import { initFx } from './fx.js';
import { runBoot } from './boot.js';
import { initHero } from './hero.js';
import { initCyberware } from './cyberware.js';
import { initLineup } from './lineup.js';
import { initProtocol } from './protocol.js';
import { initLogs } from './logs.js';
import { initOutro, initFooter } from './outro.js';
import { initVault } from './vault.js';
import { initImplant } from './implant.js';
import { initLab } from './lab.js';
import { initMap } from './map.js';
import { initText } from './text.js';
import { initNotFound } from './notfound.js';

const page = document.body.dataset.page;

// one module failing must not take the rest of the page down with it
const run = (...inits) =>
  inits.forEach((init) => {
    try {
      init();
    } catch (err) {
      console.error(`[nexform] ${init.name} failed`, err);
    }
  });

const PAGE_INITS = {
  home: [initHero, initCyberware, initLineup, initProtocol, initLogs, initOutro],
  vault: [initVault],
  implant: [initImplant],
  lab: [initLab],
  map: [initMap],
  support: [initText],
  line: [initText],
  logs: [initText],
  notfound: [initNotFound],
};

document.documentElement.classList.add('is-ready'); // styles are in: show the page (see the guard in each <head>)
run(initScroll, initTransit); // initTransit after initScroll: its in-page anchor handler must see clicks first
run(initCursor, initHeader, ...(PAGE_INITS[page] ?? []), initFooter);

// iOS Safari only applies :active (press.css) when the page listens for touches
document.addEventListener('touchstart', () => {}, { passive: true });

// wait for fonts so measurements (button widths, scramble) are right
document.fonts.ready.then(() => run(initFx, runBoot));
