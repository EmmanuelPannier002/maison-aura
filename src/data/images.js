// ==========================================================
// Photos du site : taille d'origine et texte alternatif (lu par les lecteurs d'écran).
// Le script scripts/images.js fabrique des versions plus légères
// (480, 960, 1440 px de large, en AVIF et WebP) dans public/images/generees/.
// Une photo n'est jamais agrandie au-delà de sa taille d'origine.
// ==========================================================

export const LARGEURS = [480, 960, 1440];

export const IMAGES = {
  facade: {
    largeur: 1360,
    hauteur: 1020,
    alt: 'La façade de Maison Aura à Évrecy : enseigne terracotta aux lettres crème et véranda ornée de lignes dorées',
  },
  'accueil-boutique': {
    largeur: 1360,
    hauteur: 1020,
    alt: 'L’accueil du salon : comptoir cannelé blanc et étagères de produits de soin',
  },
  'interieur-miroirs': {
    largeur: 1268,
    hauteur: 1020,
    alt: 'L’espace coiffage : miroirs en arche dorés, bouquets de fleurs séchées et fauteuils noirs',
  },
  'bacs-shampoing': {
    largeur: 773,
    hauteur: 460,
    alt: 'L’espace shampoing et Head Spa, fleurs suspendues au plafond et le mot « Recharger » au mur',
  },
  'veranda-salon': {
    largeur: 773,
    hauteur: 460,
    alt: 'La véranda du salon : fauteuils en bouclette et suspension en macramé',
  },
};

// Largeurs disponibles pour une photo : [480, 960, 1360] pour la façade, [480, 773] pour les petites
export function largeursDe(nom) {
  const max = IMAGES[nom].largeur;
  return [...LARGEURS.filter((l) => l < max), max];
}

// Chaîne « srcset » : « …/facade-480.avif 480w, …/facade-960.avif 960w, … »
export function srcset(nom, format, base = '/') {
  return largeursDe(nom)
    .map((l) => `${base}images/generees/${nom}-${l}.${format} ${l}w`)
    .join(', ');
}
