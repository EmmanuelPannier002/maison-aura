// ==========================================================
// Intro « Le Seuil » : ce qu'on voit à chaque instant du défilement.
// p va de 0 (haut de l'intro) à 1 (fin de l'intro, la page reprend).
// Fonction pure (testée) utilisée par la scène 3D (src/js/intro-seuil.js).
//   Acte 1 (0)        : l'arche, la façade, le titre.
//   Acte 2 (0 → 0,78) : on avance vers l'arche et on la franchit ;
//                       façade → accueil → salon ; « Bienvenue » au-dessus de l'arche.
//   Acte 3 (0,74 → 1) : les rubans se rejoignent en un seul fil doré qui descend au centre.
// ==========================================================

const borner = (x, min = 0, max = 1) => Math.min(max, Math.max(min, x));

// Avancement de 0 à 1 entre deux instants de la séquence
export const rampe = (p, debut, fin) => borner((p - debut) / (fin - debut));

// Départ et arrivée en douceur
export const doux = (t) => t * t * (3 - 2 * t);

// Cadrage de chaque photo dans l'arche : zoom (1 = la photo remplit juste l'arche)
// et point de la photo placé au centre de l'arche (en fraction de la photo).
// La façade : la vitrine et son médaillon doré, sous l'enseigne (même réglage que intro.css).
export const CADRAGES = {
  facade: { zoom: 1.65, centre: [0.42, 0.69] },
  'accueil-boutique': { zoom: 1.15, centre: [0.42, 0.5] },
  'interieur-miroirs': { zoom: 1.15, centre: [0.47, 0.5] },
};

export function etatSeuil(p) {
  p = borner(p);
  // 0 = façade, 1 = accueil, 2 = salon (les valeurs intermédiaires = fondu « doré »)
  const photo = doux(rampe(p, 0.18, 0.32)) + doux(rampe(p, 0.38, 0.52));
  return {
    titre: 1 - rampe(p, 0.02, 0.14), // le titre et les boutons s'effacent dès qu'on avance
    recul: doux(rampe(p, 0.03, 0.26)), // la caméra recule un peu et centre l'arche (place pour « Bienvenue »)
    approche: doux(rampe(p, 0.28, 0.66)), // puis avance jusqu'au seuil…
    franchir: doux(rampe(p, 0.64, 0.86)), // … et le franchit
    photo,
    photoOpacite: 1 - rampe(p, 0.58, 0.68), // la photo s'efface au moment de franchir l'arche
    bienvenue: rampe(p, 0.14, 0.24) * (1 - rampe(p, 0.34, 0.42)),
    convergence: doux(rampe(p, 0.6, 0.95)), // les rubans deviennent un seul fil
    defiler: 1 - rampe(p, 0, 0.05),
  };
}
