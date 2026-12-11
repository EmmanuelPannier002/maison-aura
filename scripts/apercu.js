// ==========================================================
// Aperçu de la version finale (dossier dist/), servie comme sur GitHub Pages :
// http://localhost:4173/maison-aura/  — et sur le Wi-Fi pour tester sur téléphone.
// Lancer : npm run apercu   (fait d'abord le build)
// (On n'utilise pas « vite preview » : en version 8.4.2, il refuse de servir
//  les fichiers JavaScript aux navigateurs.)
// ==========================================================
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import { extname, join, normalize } from 'node:path';

const PORT = Number(process.env.PORT) || 4173;
const BASE = '/maison-aura/';
const DIST = new URL('../dist/', import.meta.url).pathname;

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.txt': 'text/plain; charset=utf-8',
};

async function fichier(chemin) {
  try {
    const s = await stat(chemin);
    return s.isDirectory() ? fichier(join(chemin, 'index.html')) : chemin;
  } catch {
    return null;
  }
}

createServer(async (req, res) => {
  const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (url === '/' || url === '/maison-aura') {
    res.writeHead(302, { Location: BASE }).end();
    return;
  }
  // Comme GitHub Pages : seul le dossier /maison-aura/ existe
  const relatif = url.startsWith(BASE) ? url.slice(BASE.length) : null;
  const chemin = relatif === null ? null : await fichier(normalize(join(DIST, relatif)));
  if (!chemin || !chemin.startsWith(DIST)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Page introuvable');
    return;
  }
  res.writeHead(200, { 'Content-Type': TYPES[extname(chemin)] ?? 'application/octet-stream' });
  res.end(await readFile(chemin));
}).listen(PORT, '0.0.0.0', () => {
  const reseau = Object.values(networkInterfaces())
    .flat()
    .find((i) => i?.family === 'IPv4' && !i.internal)?.address;
  console.log(`\n  Aperçu de la version finale :`);
  console.log(`  ➜ Sur cet ordinateur : http://localhost:${PORT}${BASE}`);
  if (reseau) console.log(`  ➜ Sur votre téléphone (même Wi-Fi) : http://${reseau}:${PORT}${BASE}\n`);
});
