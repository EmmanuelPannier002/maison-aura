// ==========================================================
// Intro « Pousser la porte » : choisit la version à afficher.
//  1. Toujours : la version simple (GSAP + CSS), tout de suite.
//  2. Ensuite, si l'appareil le permet : la couche 3D (Three.js),
//     chargée à part, une fois la page affichée.
// Pour forcer une version (démo, tests) : ?intro=3d, ?intro=simple ou ?intro=fixe
// ==========================================================
import { activerIntroFallback } from './intro-fallback.js';

// Test léger : on ne crée PAS de contexte graphique ici (c'est coûteux au démarrage).
// La couche 3D le crée elle-même plus tard ; en cas d'échec, la version simple reste.
function webglDisponible() {
  return 'WebGL2RenderingContext' in window || 'WebGLRenderingContext' in window;
}

// Règle du brief : 4 cœurs ou moins, ou 4 Go de mémoire ou moins → version simple
function appareilFaible() {
  const coeurs = navigator.hardwareConcurrency ?? 8;
  const memoire = navigator.deviceMemory ?? 8; // inconnu sur Safari et Firefox
  return coeurs <= 4 || memoire <= 4;
}

// Compte les images par seconde pendant 1 s
function mesurerFps(duree = 1000) {
  return new Promise((resoudre) => {
    let images = 0;
    const debut = performance.now();
    const tic = (t) => {
      images++;
      if (t - debut < duree) requestAnimationFrame(tic);
      else resoudre((images * 1000) / (t - debut));
    };
    requestAnimationFrame(tic);
  });
}

const pageChargee = () =>
  new Promise((r) => (document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true })));

export function activerIntro(section) {
  if (!section) return;
  const force = new URLSearchParams(location.search).get('intro');
  if (force === 'fixe') return;

  const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sequence = activerIntroFallback(section, { zoom: !reduit || force === '3d' });
  section.dataset.introMode = reduit && force !== '3d' ? 'doux' : 'simple';

  if (force !== '3d') {
    if (force === 'simple' || reduit || appareilFaible() || !webglDisponible()) return;
  }

  pageChargee().then(async () => {
    // on mesure la fluidité seulement en haut de page, quand l'intro est à l'écran
    if (force !== '3d') {
      if (window.scrollY > section.offsetHeight) return;
      const fps = await mesurerFps();
      section.dataset.fps = Math.round(fps);
      if (fps < 40) return;
    }
    try {
      const { lancerIntro3d } = await import('./intro-3d.js');
      await lancerIntro3d(section, sequence);
    } catch (erreur) {
      // En cas de souci, la version simple reste en place : rien de cassé
      console.warn('Intro 3D indisponible, version simple conservée.', erreur);
    }
  });
}
