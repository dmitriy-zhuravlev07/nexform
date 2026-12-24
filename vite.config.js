import { existsSync, statSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { defineConfig, loadEnv } from 'vite';

const root = import.meta.dirname;
const FALLBACK_SITE_URL = 'https://nexform.dzlabs.workers.dev';

// unknown page routes get 404.html (with a real 404 status), in dev and in `vite preview`,
// the way a static host serves it in production
function notFoundPage() {
  const handler = (base, file) => (req, res, next) => {
    const accept = req.headers.accept || '';
    if (req.method !== 'GET' || !accept.includes('text/html')) return next();
    let path = new URL(req.url, 'http://x').pathname;
    try {
      path = decodeURIComponent(path);
    } catch {
      /* malformed escape (e.g. /abc%zz): no such file either way, fall through to the 404 */
    }
    if (path.startsWith('/@') || path.startsWith('/node_modules/')) return next();
    const target = join(base, path);
    const isFile = existsSync(target) && statSync(target).isFile();
    const isDir = existsSync(join(target, 'index.html'));
    // folder without the trailing slash: redirect like a static host would
    if (isDir && !path.endsWith('/')) {
      res.writeHead(301, { Location: `${path}/` });
      return res.end();
    }
    if (isFile || isDir) return next();
    // Vite's html middleware answers with 200; keep the 404 whatever it sets
    const writeHead = res.writeHead.bind(res);
    res.writeHead = (code, ...rest) => writeHead(404, ...rest);
    req.url = file;
    next();
  };
  return {
    name: 'nexform-404',
    configureServer(server) {
      return () => server.middlewares.use(handler(root, '/404.html'));
    },
    configurePreviewServer(server) {
      server.middlewares.use(handler(resolve(root, 'dist'), '/404.html'));
    },
  };
}

// multi-page static build: every page is its own HTML entry
export default defineConfig(({ mode }) => {
  // %VITE_SITE_URL% in the page heads: .env wins; a build without one (e.g. on Cloudflare) gets the live address
  // instead of a literal "%VITE_SITE_URL%" in canonical / Open Graph tags
  process.env.VITE_SITE_URL ||= loadEnv(mode, root, 'VITE_').VITE_SITE_URL || FALLBACK_SITE_URL;

  return {
    appType: 'mpa',
    plugins: [notFoundPage()],
    build: {
      rollupOptions: {
        input: {
          home: resolve(root, 'index.html'),
          vault: resolve(root, 'vault/index.html'),
          implant: resolve(root, 'implant/index.html'),
          lab: resolve(root, 'lab/index.html'),
          logs: resolve(root, 'logs/index.html'),
          line: resolve(root, 'line/index.html'),
          support: resolve(root, 'support/index.html'),
          map: resolve(root, 'map/index.html'),
          notfound: resolve(root, '404.html'),
        },
      },
    },
  };
});
