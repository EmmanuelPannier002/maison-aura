// ==========================================================
// Intro « Pousser la porte » — version simple (GSAP + CSS).
// Elle marche partout : zoom et fondu enchaîné des trois photos.
// La couche 3D (intro-3d.js), si elle se lance, se contente d'écouter
// l'avancement donné ici et de dessiner les photos à la place.
// ==========================================================
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { etatIntro } from './intro-etat.js';

gsap.registerPlugin(ScrollTrigger);
// Sur téléphone, la barre d'adresse qui se replie ne doit pas tout recalculer
ScrollTrigger.config({ ignoreMobileResize: true });

/**
 * @param {HTMLElement} section la section .intro
 * @param {{ zoom: boolean }} options zoom: false pour « mouvement réduit »
 * @returns {{ abonner(fn): void, avancement(): number, zoom: boolean }}
 */
export function activerIntroFallback(section, { zoom }) {
  const $ = (s) => section.querySelector(s);
  const plans = {
    facade: $('.intro__plan--facade'),
    accueil: $('.intro__plan--accueil'),
    salon: $('.intro__plan--salon'),
  };
  const lignes = $('.intro__plan--lignes');
  const contenu = $('.intro__contenu');
  const bienvenue = $('.intro__bienvenue');
  const fil = $('.intro__fil');
  const indice = $('.intro__defiler');
  const passer = $('.intro__passer');

  section.classList.add('intro--sequence');
  passer.hidden = false;

  // Les photos de la séquence se chargent maintenant (elles étaient cachées)
  section.querySelectorAll('img[loading="lazy"]').forEach((img) => (img.loading = 'eager'));

  const abonnes = new Set();
  const suivi = { p: 0 };

  // Rend « invisible » au sens fort (plus focalisable au clavier) quand l'opacité est nulle
  const opacite = (el, v) => {
    el.style.opacity = v;
    el.style.visibility = v < 0.01 ? 'hidden' : 'visible';
  };

  function appliquer(p) {
    const e = etatIntro(p, { zoom });
    for (const [nom, plan] of Object.entries(plans)) {
      const image = e.images[nom];
      plan.style.opacity = image.opacite;
      plan.firstElementChild.style.transform = image.echelle === 1 ? '' : `scale(${image.echelle})`;
    }
    lignes.style.opacity = e.lignes;
    lignes.firstElementChild.style.transform = plans.facade.firstElementChild.style.transform;
    opacite(contenu, e.titre);
    opacite(indice, e.indice);
    opacite(bienvenue, e.bienvenue);
    bienvenue.firstElementChild.style.transform = `translateY(${(1 - e.bienvenue) * 12}px)`;
    fil.style.transform = `scaleY(${e.fil})`;
    section.dataset.avancement = p.toFixed(3); // utile aux tests
    abonnes.forEach((fn) => fn(p, e));
  }

  gsap.to(suivi, {
    p: 1,
    ease: 'none',
    onUpdate: () => appliquer(suivi.p),
    scrollTrigger: {
      trigger: section,
      start: 'top top',
      end: 'bottom bottom',
      // léger lissage du défilement (aucun en mouvement réduit)
      scrub: zoom ? 0.6 : true,
      onLeave: () => abonnes.forEach((fn) => fn.quitter?.()),
    },
  });
  appliquer(0);

  const auto = zoom ? 'smooth' : 'instant';

  // « Passer l'intro » : on arrive au manifeste, le focus clavier suit
  passer.addEventListener('click', () => {
    const suite = document.querySelector('#manifeste');
    suite.scrollIntoView({ behavior: auto });
    const titre = suite.querySelector('h2');
    titre.setAttribute('tabindex', '-1');
    titre.focus({ preventScroll: true });
  });

  // « Faites défiler pour entrer » : avance jusqu'à « Bienvenue »
  indice.addEventListener('click', (ev) => {
    ev.preventDefault();
    const course = section.offsetHeight - window.innerHeight;
    window.scrollTo({ top: section.offsetTop + course * 0.52, behavior: auto });
  });

  return {
    zoom,
    avancement: () => suivi.p,
    abonner(fn, { quitter } = {}) {
      fn.quitter = quitter;
      abonnes.add(fn);
      fn(suivi.p, etatIntro(suivi.p, { zoom }));
      return () => abonnes.delete(fn);
    },
  };
}
