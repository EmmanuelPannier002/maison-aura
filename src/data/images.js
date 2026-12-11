// ==========================================================
// Photos du site : nom de fichier attendu et texte alternatif (lu par les lecteurs d'écran).
// La taille de chaque photo n'est PAS écrite ici : scripts/images.js la lit dans le fichier
// déposé (public/images/<nom>.jpg, .png, .webp…) et fabrique des versions plus légères
// (480 à 2560 px de large, AVIF et WebP) dans public/images/generees/.
// Une photo n'est jamais agrandie au-delà de sa taille d'origine.
// Remplacer une photo : voir le README, « Remplacer les photos ».
// ==========================================================
import DIMENSIONS from './images-dimensions.js';

export const LARGEURS = [480, 960, 1440, 1920, 2560];
export const LARGEUR_MAX = 2560;

// Photos du salon (toujours présentes)
const SALON = {
  facade: 'La façade de Maison Aura à Évrecy : enseigne terracotta aux lettres crème et véranda ornée de lignes dorées',
  'accueil-boutique': 'L’accueil du salon : comptoir cannelé blanc et étagères de produits de soin',
  'interieur-miroirs': 'L’espace coiffage : miroirs en arche dorés, bouquets de fleurs séchées et fauteuils noirs',
  'bacs-shampoing': 'L’espace shampoing et Head Spa, fleurs suspendues au plafond et le mot « Recharger » au mur',
  'veranda-salon': 'La véranda du salon : fauteuils en bouclette et suspension en macramé',
};

// Photos attendues plus tard : tant qu'elles manquent, le site affiche « Photo à venir »
const SIGNATURES = {
  'signature-textures': 'Une coiffure sur cheveux bouclés réalisée au salon',
  'signature-colorimetrie': 'Une séance de colorimétrie au salon',
};

// « Caëcilie » → « equipe-caecilie »
export function nomPhotoEquipe(prenom) {
  return `equipe-${prenom.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
}

function texteAlternatif(nom) {
  if (SALON[nom]) return SALON[nom];
  if (SIGNATURES[nom]) return SIGNATURES[nom];
  return '';
}

// Le script ne prend que les photos prévues (pas les fichiers de travail)
export function photoConnue(nom) {
  return nom in SALON || nom in SIGNATURES || nom.startsWith('equipe-');
}

// IMAGES.facade = { largeur, hauteur, largeurs: [480, 960, 1360], alt }
export const IMAGES = Object.fromEntries(
  Object.entries(DIMENSIONS).map(([nom, d]) => [nom, { ...d, alt: texteAlternatif(nom) }]),
);

export function photoDisponible(nom) {
  return nom in IMAGES;
}

export function largeursDe(nom) {
  return IMAGES[nom].largeurs;
}

// Chaîne « srcset » : « …/facade-480.avif 480w, …/facade-960.avif 960w, … »
export function srcset(nom, format, base = '/') {
  return largeursDe(nom)
    .map((l) => `${base}images/generees/${nom}-${l}.${format} ${l}w`)
    .join(', ');
}

// Version de secours (navigateurs très anciens) : la plus grande version WebP
export function srcSecours(nom, base = '/') {
  return `${base}images/generees/${nom}-${largeursDe(nom).at(-1)}.webp`;
}

// Balise <picture> complète (utilisée au build pour la page et dans le navigateur pour l'équipe)
export function balisePhoto(nom, { base = '/', sizes = '100vw', classe = '', alt, prioritaire = false } = {}) {
  const image = IMAGES[nom];
  const chargement = prioritaire ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"';
  return `<picture${classe ? ` class="${classe}"` : ''}>`
    + `<source type="image/avif" srcset="${srcset(nom, 'avif', base)}" sizes="${sizes}" />`
    + `<source type="image/webp" srcset="${srcset(nom, 'webp', base)}" sizes="${sizes}" />`
    + `<img src="${srcSecours(nom, base)}" alt="${alt ?? image.alt}" width="${image.largeur}" height="${image.hauteur}" ${chargement} />`
    + `</picture>`;
}
