// ==========================================================
// Prépare les photos du site (lancé automatiquement avant « npm run dev » et « npm run build »).
//
// 1. Cherche les photos déposées dans public/images/ (.jpg, .jpeg, .png, .webp, .heic),
//    par exemple facade.jpg, equipe-julie.png ou signature-textures.webp.
// 2. Lit leur vraie taille et l'écrit dans src/data/images-dimensions.js
//    (rien n'est codé en dur : une nouvelle photo, plus grande ou d'un autre format, est prise telle quelle).
// 3. Fabrique les versions légères (AVIF + WebP) dans public/images/generees/,
//    de 480 px jusqu'à 2560 px de large, sans jamais agrandir une photo.
//
// Les fichiers déjà à jour ne sont pas refaits. Voir le README, « Remplacer les photos ».
// ==========================================================
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, stat, unlink, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { LARGEURS, LARGEUR_MAX, photoConnue } from '../src/data/images.js';

const source = 'public/images';
const sortie = 'public/images/generees';
const fichierDimensions = 'src/data/images-dimensions.js';
const EXTENSIONS = ['.webp', '.jpg', '.jpeg', '.png', '.heic'];

await mkdir(sortie, { recursive: true });

// --- 1. Repérer les photos (si une même photo existe en deux formats, la plus récente gagne)
const trouvees = new Map();
for (const fichier of await readdir(source)) {
  const point = fichier.lastIndexOf('.');
  const nom = fichier.slice(0, point);
  const extension = fichier.slice(point).toLowerCase();
  if (!EXTENSIONS.includes(extension) || nom.endsWith('-depth') || !photoConnue(nom)) continue;
  const chemin = `${source}/${fichier}`;
  const date = (await stat(chemin)).mtimeMs;
  if (!trouvees.has(nom) || trouvees.get(nom).date < date) trouvees.set(nom, { chemin, date, extension });
}

// Les photos d'iPhone (.heic) : converties en .jpg avec l'outil intégré au Mac
for (const [nom, photo] of trouvees) {
  if (photo.extension !== '.heic') continue;
  const jpg = `${source}/${nom}.jpg`;
  try {
    execFileSync('sips', ['-s', 'format', 'jpeg', photo.chemin, '--out', jpg], { stdio: 'ignore' });
    trouvees.set(nom, { chemin: jpg, date: (await stat(jpg)).mtimeMs, extension: '.jpg' });
    console.log(`Images : ${nom}.heic converti en ${nom}.jpg`);
  } catch {
    throw new Error(`Impossible de lire ${photo.chemin}. Ouvrez-la dans Aperçu, puis Fichier › Exporter… au format JPEG, et relancez.`);
  }
}

// --- 2. Lire les vraies dimensions (en tenant compte de l'orientation des photos de téléphone)
const dimensions = {};
for (const nom of [...trouvees.keys()].sort()) {
  const meta = await sharp(trouvees.get(nom).chemin).metadata();
  const tourne = (meta.orientation ?? 1) >= 5;
  const largeurSource = tourne ? meta.height : meta.width;
  const hauteurSource = tourne ? meta.width : meta.height;
  const largeur = Math.min(largeurSource, LARGEUR_MAX);
  const hauteur = Math.round((hauteurSource * largeur) / largeurSource);
  dimensions[nom] = { largeur, hauteur, largeurs: [...LARGEURS.filter((l) => l < largeur), largeur] };
}

const contenu = `// Fichier fabriqué par scripts/images.js : ne pas modifier à la main.\n// Taille réelle de chaque photo trouvée dans public/images/ (plafonnée à ${LARGEUR_MAX} px de large).\nexport default ${JSON.stringify(dimensions, null, 2)};\n`;
const ancien = existsSync(fichierDimensions) ? await readFile(fichierDimensions, 'utf8') : '';
if (ancien !== contenu) await writeFile(fichierDimensions, contenu);

// --- 3. Versions légères
const attendus = new Set();
let faites = 0;
for (const [nom, { largeurs }] of Object.entries(dimensions)) {
  const { chemin, date } = trouvees.get(nom);
  for (const largeur of largeurs) {
    for (const format of ['avif', 'webp']) {
      const fichier = `${sortie}/${nom}-${largeur}.${format}`;
      attendus.add(fichier);
      const existe = await stat(fichier).catch(() => null);
      if (existe && existe.mtimeMs > date) continue;
      const image = sharp(chemin).rotate().resize({ width: largeur, withoutEnlargement: true });
      await (format === 'avif' ? image.avif({ quality: 55 }) : image.webp({ quality: 78 })).toFile(fichier);
      faites++;
    }
  }
}

// Ménage : versions d'anciennes photos (autre taille, photo retirée)
let retirees = 0;
for (const fichier of await readdir(sortie)) {
  if (!attendus.has(`${sortie}/${fichier}`)) {
    await unlink(`${sortie}/${fichier}`);
    retirees++;
  }
}

// Cartes de profondeur de l'intro 3D : refaites seulement s'il en manque une
const manquantes = ['facade', 'accueil-boutique', 'interieur-miroirs'].filter((n) => !existsSync(`${source}/${n}-depth.webp`));
if (manquantes.length) execFileSync('node', ['scripts/profondeurs.js'], { stdio: 'inherit' });

console.log(
  `Images : ${Object.keys(dimensions).length} photo(s) trouvée(s), ${faites} version(s) fabriquée(s)`
    + `${retirees ? `, ${retirees} ancienne(s) retirée(s)` : ''} dans ${sortie}/`,
);
