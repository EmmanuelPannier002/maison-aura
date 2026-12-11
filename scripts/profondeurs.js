// ==========================================================
// Fabrique des cartes de profondeur APPROXIMATIVES pour l'intro 3D :
// public/images/<photo>-depth.webp (blanc = proche, noir = loin).
// Ce sont des formes floues dessinées à la main (coordonnées en % de la photo).
// À remplacer plus tard par de vraies cartes de profondeur, du même nom.
// Lancer : node scripts/profondeurs.js
// ==========================================================
import sharp from 'sharp';

const L = 400; // largeur de la carte (le flou rend toute précision inutile)

const gris = (v) => `rgb(${Math.round(v * 255)},${Math.round(v * 255)},${Math.round(v * 255)})`;
const rect = (x, y, w, h, v) => `<rect x="${x}%" y="${y}%" width="${w}%" height="${h}%" fill="${gris(v)}"/>`;
const ellipse = (cx, cy, rx, ry, v) => `<ellipse cx="${cx}%" cy="${cy}%" rx="${rx}%" ry="${ry}%" fill="${gris(v)}"/>`;
// dégradé vertical (du haut vers le bas)
const degradeV = (id, y, h, haut, bas) =>
  `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${gris(haut)}"/><stop offset="1" stop-color="${gris(bas)}"/></linearGradient></defs>` +
  `<rect x="0" y="${y}%" width="100%" height="${h}%" fill="url(#${id})"/>`;
const degradeH = (id, x, w, y, h, gauche, droite) =>
  `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${gris(gauche)}"/><stop offset="1" stop-color="${gris(droite)}"/></linearGradient></defs>` +
  `<rect x="${x}%" y="${y}%" width="${w}%" height="${h}%" fill="url(#${id})"/>`;

const CARTES = {
  facade: {
    ratio: 1020 / 1360,
    formes: [
      rect(0, 0, 100, 100, 0.3), // toit et mur : fond
      degradeV('sol', 78, 22, 0.55, 1), // pelouse et allée : de plus en plus proche
      rect(2, 30, 96, 52, 0.5), // véranda
      rect(26, 36, 54, 46, 0.55), // vitrine centrale
      rect(24, 17, 58, 18, 0.62), // enseigne, en avancée
    ],
  },
  'accueil-boutique': {
    ratio: 1020 / 1360,
    formes: [
      rect(0, 0, 100, 100, 0.4),
      degradeV('plafond', 0, 22, 0.55, 0.35),
      degradeV('sol', 55, 45, 0.45, 1),
      rect(33, 18, 17, 36, 0.1), // couloir du fond
      rect(0, 20, 30, 40, 0.35), // fenêtres
      rect(17, 42, 23, 26, 0.62), // comptoir
      rect(51, 2, 34, 74, 0.6), // étagères
      rect(81, 4, 13, 64, 0.68), // pilier terracotta
      ellipse(84, 88, 22, 22, 0.95), // présentoir au premier plan
    ],
  },
  'interieur-miroirs': {
    ratio: 1020 / 1268,
    formes: [
      degradeH('mur', 0, 72, 0, 100, 0.72, 0.25), // mur gauche qui fuit vers le fond
      rect(70, 0, 30, 100, 0.2), // mur du fond
      degradeV('sol', 56, 44, 0.3, 0.9),
      ellipse(92, 38, 7, 22, 0.42), // pampa
      ellipse(70, 56, 9, 14, 0.55), // 3e fauteuil
      ellipse(70, 65, 13, 20, 0.75), // 2e fauteuil
      ellipse(44, 80, 18, 24, 0.95), // fauteuil du premier plan
    ],
  },
};

for (const [nom, { ratio, formes }] of Object.entries(CARTES)) {
  const H = Math.round(L * ratio);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${L}" height="${H}">${formes.join('')}</svg>`;
  await sharp(Buffer.from(svg))
    .blur(14)
    .grayscale()
    .webp({ quality: 80 })
    .toFile(`public/images/${nom}-depth.webp`);
  console.log(`✓ public/images/${nom}-depth.webp`);
}
