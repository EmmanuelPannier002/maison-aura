// ==========================================================
// Intro « Le Seuil » : choisit la version à afficher.
//  - Version fixe (repli) : l'arche, la photo et le titre, sans section épinglée.
//    Pour : mouvement réduit, pas de WebGL 2, appareil très faible, ou ?intro=fixe.
//  - Version 3D : la scène Three.js (chargée à part) prend le relais de l'arche
//    et se pilote au défilement. Si elle est trop lente ou échoue : retour au repli.
// La décision est prise une première fois dans <head> (classe html.avec-intro),
// avec les mêmes règles qu'ici, pour que la hauteur de la page ne change pas.
// Pour forcer une version (démo, tests) : ?intro=3d ou ?intro=fixe
// ==========================================================

export function versionIntro({ force, reduit, webgl2, coeurs = 8, memoire = 8 }) {
  if (force === '3d') return '3d';
  if (force === 'fixe' || force === 'simple') return 'fixe';
  if (reduit || !webgl2) return 'fixe';
  if (coeurs <= 2 || memoire <= 2) return 'fixe'; // appareil très faible
  return '3d';
}

// Revient à la version fixe sans que le contenu ne saute sous les yeux
export function passerAuRepli(section) {
  const suivant = section.nextElementSibling;
  const avant = suivant?.getBoundingClientRect().top ?? 0;
  document.documentElement.classList.remove('avec-intro');
  section.classList.remove('intro--3d');
  section.querySelector('.intro__passer').hidden = true;
  section.dataset.introMode = 'fixe';
  if (scrollY > 0 && suivant) scrollBy(0, suivant.getBoundingClientRect().top - avant);
}

const quandInactif = (fn) => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 1200 }) : setTimeout(fn, 300));

export function activerIntro(section) {
  if (!section) return;
  const parametres = new URLSearchParams(location.search);
  const fond = parametres.get('fond');
  if (fond === 'clair' || fond === 'sombre') section.dataset.fond = fond;

  const version = versionIntro({
    force: parametres.get('intro'),
    reduit: matchMedia('(prefers-reduced-motion: reduce)').matches,
    webgl2: 'WebGL2RenderingContext' in window,
    coeurs: navigator.hardwareConcurrency,
    memoire: navigator.deviceMemory,
  });
  if (version !== '3d') {
    document.documentElement.classList.remove('avec-intro');
    section.dataset.introMode = 'fixe';
    return;
  }
  document.documentElement.classList.add('avec-intro');
  section.dataset.introMode = '3d';

  // « Passer l'intro » : directement au manifeste, le focus suit
  const passer = section.querySelector('.intro__passer');
  passer.hidden = false;
  const manifeste = document.querySelector('#manifeste');
  passer.addEventListener('click', () => {
    manifeste.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    const titre = manifeste.querySelector('h2');
    titre.setAttribute('tabindex', '-1');
    titre.focus({ preventScroll: true });
  });

  // La 3D est chargée dès que le navigateur a un moment libre (la page est déjà affichée)
  quandInactif(async () => {
    try {
      const { lancerSeuil } = await import('./intro-seuil.js');
      await lancerSeuil(section, { repli: () => passerAuRepli(section), force: parametres.get('intro') === '3d' });
    } catch (erreur) {
      console.warn('Intro 3D indisponible : version fixe.', erreur);
      passerAuRepli(section);
    }
  });
}
