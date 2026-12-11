// ==========================================================
// Intro « Pousser la porte » : ce qu'on voit à chaque instant.
// p va de 0 (haut de l'intro) à 1 (fin de l'intro).
// Cette fonction pure sert aux deux versions : la simple (CSS/GSAP)
// et la 3D (Three.js). Les deux restent donc parfaitement synchronisées.
// ==========================================================

const borner = (x, min = 0, max = 1) => Math.min(max, Math.max(min, x));

// Avancement de 0 à 1 entre deux instants de la séquence
export const rampe = (p, debut, fin) => borner((p - debut) / (fin - debut));

// Courbes d'accélération (départ et arrivée en douceur)
const doux = (t) => t * t * (3 - 2 * t);
const accelere = (t) => t * t;
const ralentit = (t) => 1 - (1 - t) * (1 - t);

// Point vers lequel on « entre » dans chaque photo (en % de la photo)
export const ORIGINES = {
  facade: [53, 56], // le centre de la vitrine, sous l'enseigne
  accueil: [42, 36], // le couloir au fond de l'accueil
  salon: [45, 50],
};

/**
 * @param {number} p avancement de 0 à 1
 * @param {{ zoom?: boolean }} options zoom: false pour « mouvement réduit » (fondus seulement)
 */
export function etatIntro(p, { zoom = true } = {}) {
  p = borner(p);
  const z = zoom ? 1 : 0;

  const sortieFacade = rampe(p, 0.05, 0.4);
  const entreeAccueil = rampe(p, 0.28, 0.42);
  const sortieAccueil = rampe(p, 0.58, 0.82);
  const entreeSalon = rampe(p, 0.7, 0.86);
  const finSalon = rampe(p, 0.84, 1);

  return {
    images: {
      facade: {
        opacite: 1,
        echelle: 1 + z * 0.9 * accelere(sortieFacade),
        flou: z * rampe(p, 0.24, 0.4),
      },
      accueil: {
        opacite: doux(entreeAccueil),
        echelle: 1 + z * (0.2 * (1 - ralentit(entreeAccueil)) + 0.55 * accelere(sortieAccueil)),
        flou: z * rampe(p, 0.7, 0.82),
      },
      salon: {
        opacite: doux(entreeSalon),
        echelle: 1 + z * (0.2 * (1 - ralentit(entreeSalon)) + 0.05 * finSalon),
        flou: 0,
      },
    },
    // Lignes dorées dessinées sur la vitre : elles suivent la façade puis s'effacent
    lignes: 1 - doux(rampe(p, 0.2, 0.36)),
    titre: 1 - doux(rampe(p, 0.02, 0.14)),
    indice: 1 - rampe(p, 0, 0.05),
    bienvenue: doux(rampe(p, 0.38, 0.47)) * (1 - doux(rampe(p, 0.62, 0.7))),
    fil: doux(finSalon),
  };
}
