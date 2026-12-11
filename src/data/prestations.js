// ==========================================================
// Prestations et tarifs — SOURCE UNIQUE DE VÉRITÉ.
// Prix relevés sur Planity le 8 décembre 2026 (liste partielle).
//
// Règles :
//  - Ne jamais inventer un prix : si on ne le connaît pas → prix: null
//    (le site affichera « Tarif sur Planity »).
//  - planityUrl: null → le bouton « Réserver » ouvre la page Planity du salon.
//    Plus tard, coller ici le lien direct de chaque prestation.
// ==========================================================

import { salon } from './salon.js';

// --- Libellés affichés sur le site -------------------------------------

export const FAMILLES = {
  coiffage: 'Coiffage',
  coupe: 'Coupe',
  'head-spa': 'Head Spa',
  'soin-bot': 'Soin bot réparateur',
  metamorphose: 'Métamorphose',
  colorimetrie: 'Colorimétrie',
  couleur: 'Couleur',
  consultation: 'Consultation',
  evenement: 'Événementiel',
  barbe: 'Barbe',
};

export const TEXTURES = {
  lisses: 'Lisses',
  boucles: 'Ondulés / Bouclés',
  crepus: 'Frisés / Crépus',
  toutes: 'Toutes textures',
};

export const LONGUEURS = {
  'tres-courts': 'Très courts',
  courts: 'Courts',
  'milong-fins': 'Mi-longs / longs fins',
  'milong-epais': 'Mi-longs / longs épais',
};

// --- Petite fonction pour écrire chaque prestation sur une ligne ---------
// p(id, famille, texture, longueur, nom, duree, prix)
function p(id, famille, texture, longueur, nom, duree, prix, extra = {}) {
  return { id, famille, texture, longueur, nom, duree, prix, planityUrl: null, ...extra };
}

// --- La liste ------------------------------------------------------------

export const prestations = [
  // Métamorphose
  p('metamorphose-lisses', 'metamorphose', 'lisses', null, 'Métamorphose — Lisses', '4h', 389),
  p('metamorphose-boucles', 'metamorphose', 'boucles', null, 'Métamorphose — Ondulés/Bouclés', '4h30', 409),
  p('metamorphose-crepus', 'metamorphose', 'crepus', null, 'Métamorphose — Frisés/Crépus', '5h', 539),

  // Colorimétrie & consultation
  p('colorimetrie-signature', 'colorimetrie', 'toutes', null, 'Colorimétrie Signature', '45 min', 60),
  p('consultation-sur-place', 'consultation', 'toutes', null, 'Consultation sur place', '30 min', 32),
  p('consultation-visio', 'consultation', 'toutes', null, 'Consultation en visio', '30 min', 32),

  // Lisses — brushing et coupe
  p('lisses-brushing-tres-courts', 'coiffage', 'lisses', 'tres-courts', 'Lisses — Brushing, très courts', '30 min', 25),
  p('lisses-brushing-courts', 'coiffage', 'lisses', 'courts', 'Lisses — Brushing, courts', '30 min', 32),
  p('lisses-brushing-milong-fins', 'coiffage', 'lisses', 'milong-fins', 'Lisses — Brushing, mi-longs/longs fins', '30 min', 35),
  p('lisses-brushing-milong-epais', 'coiffage', 'lisses', 'milong-epais', 'Lisses — Brushing, mi-longs/longs épais', '35 min', 48),
  p('lisses-coupe-tres-courts', 'coupe', 'lisses', 'tres-courts', 'Lisses — Coupe, très courts', '30 min', 32),

  // Ondulés / Bouclés — coiffage et coupe
  p('boucles-coiffage-tres-courts', 'coiffage', 'boucles', 'tres-courts', 'Ondulés/Bouclés — Coiffage, très courts', '30 min', 32),
  p('boucles-coiffage-courts', 'coiffage', 'boucles', 'courts', 'Ondulés/Bouclés — Coiffage, courts', '30 min', 35),
  p('boucles-coiffage-milong-fins', 'coiffage', 'boucles', 'milong-fins', 'Ondulés/Bouclés — Coiffage, mi-longs/longs fins', '45 min', 48),
  p('boucles-coiffage-milong-epais', 'coiffage', 'boucles', 'milong-epais', 'Ondulés/Bouclés — Coiffage, mi-longs/longs épais', '45 min', 50),
  p('boucles-coupe-tres-courts', 'coupe', 'boucles', 'tres-courts', 'Ondulés/Bouclés — Coupe, très courts', '45 min', 49),

  // Frisés / Crépus — coiffage et coupe
  p('crepus-coiffage-tres-courts', 'coiffage', 'crepus', 'tres-courts', 'Frisés/Crépus — Coiffage, très courts', '45 min', 49),
  p('crepus-coiffage-courts', 'coiffage', 'crepus', 'courts', 'Frisés/Crépus — Coiffage, courts', '1h', 65),
  p('crepus-coiffage-milong-fins', 'coiffage', 'crepus', 'milong-fins', 'Frisés/Crépus — Coiffage, mi-longs/longs fins', '1h15', 82),
  p('crepus-coiffage-milong-epais', 'coiffage', 'crepus', 'milong-epais', 'Frisés/Crépus — Coiffage, mi-longs/longs épais', '1h45', 115),
  p('crepus-coupe-tres-courts', 'coupe', 'crepus', 'tres-courts', 'Frisés/Crépus — Coupe, très courts', '1h', 65),

  // Head Spa — Lisses
  p('headspa-lisses-tres-courts', 'head-spa', 'lisses', 'tres-courts', 'Head Spa — Lisses, très courts', '1h15', 79),
  p('headspa-lisses-courts', 'head-spa', 'lisses', 'courts', 'Head Spa — Lisses, courts', '1h15', 100),
  p('headspa-lisses-milong-fins', 'head-spa', 'lisses', 'milong-fins', 'Head Spa — Lisses, mi-longs/longs fins', '1h15', 120),
  p('headspa-lisses-milong-epais', 'head-spa', 'lisses', 'milong-epais', 'Head Spa — Lisses, mi-longs/longs épais', '1h30', 125),

  // Head Spa — Ondulés / Bouclés
  p('headspa-boucles-tres-courts', 'head-spa', 'boucles', 'tres-courts', 'Head Spa — Ondulés/Bouclés, très courts', '1h15', 81),
  p('headspa-boucles-courts', 'head-spa', 'boucles', 'courts', 'Head Spa — Ondulés/Bouclés, courts', '1h15', 104),
  p('headspa-boucles-milong-fins', 'head-spa', 'boucles', 'milong-fins', 'Head Spa — Ondulés/Bouclés, mi-longs/longs fins', '1h30', 120),
  p('headspa-boucles-milong-epais', 'head-spa', 'boucles', 'milong-epais', 'Head Spa — Ondulés/Bouclés, mi-longs/longs épais', '1h30', 125),

  // Head Spa — Frisés / Crépus
  p('headspa-crepus-tres-courts', 'head-spa', 'crepus', 'tres-courts', 'Head Spa — Frisés/Crépus, très courts', '1h30', 99),
  p('headspa-crepus-courts', 'head-spa', 'crepus', 'courts', 'Head Spa — Frisés/Crépus, courts', '1h45', 113.5),
  p('headspa-crepus-milong-fins', 'head-spa', 'crepus', 'milong-fins', 'Head Spa — Frisés/Crépus, mi-longs/longs fins', '2h', 128.7),
  p('headspa-crepus-milong-epais', 'head-spa', 'crepus', 'milong-epais', 'Head Spa — Frisés/Crépus, mi-longs/longs épais', '2h30', 158.4),

  // Soin bot réparateur
  p('supplement-soin-bot', 'soin-bot', 'toutes', null, 'Supplément Soin bot réparateur (sur un Head Spa)', '15 min', 22.5, { supplement: true }),
  p('soinbot-lisses-courts-brushing', 'soin-bot', 'lisses', 'courts', 'Soin bot réparateur — Lisses, courts, brushing', '55 min', 67),
  p('soinbot-lisses-courts-coupe-brushing', 'soin-bot', 'lisses', 'courts', 'Soin bot réparateur — Lisses, courts, coupe + brushing', '1h15', 84.5),
  p('soinbot-lisses-milong-fins-brushing', 'soin-bot', 'lisses', 'milong-fins', 'Soin bot réparateur — Lisses, mi-longs/longs fins, brushing', '55 min', 85),
  p('soinbot-lisses-milong-fins-coupe-brushing', 'soin-bot', 'lisses', 'milong-fins', 'Soin bot réparateur — Lisses, mi-longs/longs fins, coupe + brushing', '1h15', 102.5),
  p('soinbot-lisses-milong-epais-brushing', 'soin-bot', 'lisses', 'milong-epais', 'Soin bot réparateur — Lisses, mi-longs/longs épais, brushing', '1h', 103),

  // Événementiel
  p('evenement-tous-types', 'evenement', 'toutes', null, 'Coiffure événementielle — tous types', '1h', 65),
  p('evenement-mariage', 'evenement', 'toutes', null, 'Mariage — essai + coupe', '1h', 130),

  // Barbe
  p('barbe-rituel', 'barbe', 'toutes', null, 'Rituel barbe — entretien + soin', '20 min', 24),

  // Prix non relevés — À COMPLÉTER samedi au salon
  p('couleur-gloss', 'couleur', 'toutes', null, 'Couleur / Gloss', null, null),
  p('balayage', 'couleur', 'toutes', null, 'Balayage', null, null),
  p('junior', 'coupe', 'toutes', null, 'Junior', null, null),
];

// --- Fonctions utiles ------------------------------------------------------

// Lien de réservation d'une prestation (lien direct s'il existe, sinon page du salon)
export function lienPlanity(prestation) {
  return prestation?.planityUrl ?? salon.planityBase;
}

// Format français : 113,5 → « 113,50 € » ; 25 → « 25 € »
export function formatPrix(prix) {
  if (prix == null) return 'Tarif sur Planity';
  const decimales = Number.isInteger(prix) ? 0 : 2; // deux décimales dès qu'il y a des centimes
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  }).format(prix);
}

// Plus petit prix connu d'une liste (pour « à partir de … »), ou null.
// Les suppléments sont ignorés : ce ne sont pas des prestations seules.
export function prixMinimum(liste) {
  const prix = liste.filter((x) => !x.supplement).map((x) => x.prix).filter((x) => x != null);
  return prix.length ? Math.min(...prix) : null;
}

// Prestations d'une famille (et éventuellement d'une texture)
export function parFamille(famille, texture = null) {
  return prestations.filter(
    (x) => x.famille === famille && (!texture || x.texture === texture || x.texture === 'toutes'),
  );
}

export const MENTION_TARIFS =
  'Tarifs indicatifs, susceptibles d’évoluer. Le tarif exact est affiché lors de la réservation.';
export const TARIF_INCONNU = 'Tarif selon vos cheveux — voir sur Planity';
