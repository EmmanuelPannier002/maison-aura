// Fabrique les versions responsive des photos (lancé automatiquement avant « npm run dev » et « npm run build »).
// Les fichiers déjà à jour ne sont pas refaits.
import { mkdir, stat } from 'node:fs/promises';
import sharp from 'sharp';
import { IMAGES, largeursDe } from '../src/data/images.js';

const source = 'public/images';
const sortie = 'public/images/generees';
await mkdir(sortie, { recursive: true });

let faites = 0;
for (const nom of Object.keys(IMAGES)) {
  const original = `${source}/${nom}.webp`;
  const dateOriginal = (await stat(original)).mtimeMs;
  for (const largeur of largeursDe(nom)) {
    for (const format of ['avif', 'webp']) {
      const fichier = `${sortie}/${nom}-${largeur}.${format}`;
      const existe = await stat(fichier).catch(() => null);
      if (existe && existe.mtimeMs > dateOriginal) continue;
      const image = sharp(original).resize({ width: largeur, withoutEnlargement: true });
      await (format === 'avif' ? image.avif({ quality: 55 }) : image.webp({ quality: 78 })).toFile(fichier);
      faites++;
    }
  }
}
console.log(`Images : ${faites} variante(s) générée(s) dans ${sortie}/`);
