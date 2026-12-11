// ==========================================================
// Animations du site (après l'intro).
//  - Le fil doré : sur ordinateur, une ligne dorée qui part de l'intro
//    et se dessine au fil du défilement, d'une marge à l'autre, entre les sections.
//    Sur téléphone et tablette : seuls les petits ornements sous les titres se dessinent.
//  - Apparition douce des titres et des cartes (fondu + léger déplacement).
// Avec « mouvement réduit » : rien ne bouge, le fil est affiché tout tracé.
// Sans JavaScript : tout est simplement visible.
// ==========================================================
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { construireChemin } from './fil-dore.js';

gsap.registerPlugin(ScrollTrigger);

const NS = 'http://www.w3.org/2000/svg';
const ORDINATEUR = '(min-width: 1280px)'; // en dessous, les marges sont trop étroites pour le fil
const MOUVEMENT_OK = '(prefers-reduced-motion: no-preference)';
const MOUVEMENT_REDUIT = '(prefers-reduced-motion: reduce)';

// Ce qui apparaît en douceur, groupe par groupe (les éléments d'un même groupe se suivent)
const GROUPES = [
  '.section__tete > :not(.ornement)',
  '.pilier',
  '.carte-arche',
  '.etape',
  '.texture',
  '.membre',
  '.avis__cadre > *',
  '.offrir__cadre > *',
  '.infos__bloc, .infos__photo',
  '.autre-salon__cadre > *',
];

// ---------- Le fil doré (ordinateur) ----------
function creerFil(main) {
  const premiere = document.querySelector('#manifeste');
  const derniere = document.querySelector('.autre-salon');
  const sections = [...main.querySelectorAll(':scope > section.section')];
  if (!premiere || !derniere) return () => {};

  const svg = document.createElementNS(NS, 'svg');
  svg.classList.add('fil-dore');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const trace = document.createElementNS(NS, 'path');
  trace.classList.add('fil-dore__trace');
  const pointe = document.createElementNS(NS, 'circle');
  pointe.classList.add('fil-dore__pointe');
  pointe.setAttribute('r', '3');
  svg.append(trace, pointe);
  main.prepend(svg);

  const reduit = matchMedia(MOUVEMENT_REDUIT).matches;
  let table = []; // longueur du tracé atteinte à chaque hauteur
  let longueur = 0;
  let haut = 0;

  // (Re)dessine le chemin selon la taille actuelle de la page
  function mesurer() {
    const repere = document.querySelector('#manifeste .conteneur').getBoundingClientRect();
    const largeur = main.clientWidth;
    haut = premiere.offsetTop;
    const bas = derniere.offsetTop + derniere.offsetHeight;
    const limites = sections.filter((s) => s.offsetTop > haut && s.offsetTop < bas).map((s) => s.offsetTop - haut);
    const d = construireChemin({
      largeur,
      hauteur: bas - haut,
      marge: repere.left,
      limites,
    });
    svg.style.top = `${haut}px`;
    svg.setAttribute('width', largeur);
    svg.setAttribute('height', bas - haut);
    svg.setAttribute('viewBox', `0 0 ${largeur} ${bas - haut}`);
    trace.setAttribute('d', d);
    longueur = trace.getTotalLength();
    trace.style.strokeDasharray = `${longueur}`;
    table = [];
    for (let l = 0; l <= longueur; l += 12) {
      const pt = trace.getPointAtLength(l);
      table.push({ l, x: pt.x, y: pt.y });
    }
    dessiner(true);
  }

  // Longueur à tracer pour que la pointe soit à la hauteur y
  function longueurA(y) {
    let bas = 0;
    let hautI = table.length - 1;
    if (!table.length || y <= 0) return 0;
    if (y >= table[hautI].y) return longueur;
    while (hautI - bas > 1) {
      const m = (bas + hautI) >> 1;
      if (table[m].y < y) bas = m;
      else hautI = m;
    }
    return table[hautI].l;
  }

  const etat = { l: 0 };
  function afficher() {
    trace.style.strokeDashoffset = `${longueur - etat.l}`;
    const i = Math.min(table.length - 1, Math.round(etat.l / 12));
    const pt = table[i];
    if (pt) {
      pointe.setAttribute('cx', pt.x);
      pointe.setAttribute('cy', pt.y);
    }
    pointe.style.opacity = etat.l > 2 && etat.l < longueur - 2 ? 1 : 0;
  }
  const suivre = reduit ? null : gsap.quickTo(etat, 'l', { duration: 0.6, ease: 'power3.out', onUpdate: afficher });

  function dessiner(immediat = false) {
    if (reduit) {
      etat.l = longueur;
      return afficher();
    }
    // la pointe suit une ligne située aux deux tiers de l'écran
    const cible = longueurA(scrollY + innerHeight * 0.66 - (main.offsetTop + haut));
    if (immediat) {
      etat.l = cible;
      suivre(cible, cible);
      afficher();
    } else suivre(cible);
  }

  const auDefilement = () => dessiner();
  addEventListener('scroll', auDefilement, { passive: true });

  // La page change de hauteur (accordéons, filtres, polices…) : on recalcule
  let attente = 0;
  const observateur = new ResizeObserver(() => {
    cancelAnimationFrame(attente);
    attente = requestAnimationFrame(mesurer);
  });
  observateur.observe(main);
  mesurer();

  return () => {
    removeEventListener('scroll', auDefilement);
    observateur.disconnect();
    svg.remove();
  };
}

// ---------- Petits ornements dorés sous les titres ----------
function dessinerOrnements() {
  document.querySelectorAll('.ornement path').forEach((path) => {
    path.setAttribute('pathLength', '1');
    gsap.fromTo(
      path,
      { strokeDasharray: 1, strokeDashoffset: 1 },
      {
        strokeDashoffset: 0,
        duration: 1.2,
        ease: 'power2.inOut',
        scrollTrigger: { trigger: path, start: 'top 90%', once: true },
      },
    );
  });
}

// ---------- Apparitions en douceur ----------
function faireApparaitre() {
  for (const selecteur of GROUPES) {
    const elements = gsap.utils.toArray(selecteur);
    if (!elements.length) continue;
    gsap.set(elements, { opacity: 0, y: 24 });
    ScrollTrigger.batch(elements, {
      start: 'top 88%',
      once: true,
      onEnter: (lot) =>
        gsap.to(lot, { opacity: 1, y: 0, duration: 0.9, ease: 'power2.out', stagger: 0.12, clearProps: 'transform' }),
    });
  }
  // Au clavier : un élément qui reçoit le focus apparaît tout de suite, sans attendre l'animation
  document.addEventListener('focusin', (e) => {
    for (let n = e.target; n && n !== document.body; n = n.parentElement) {
      if (n.style.opacity === '0') gsap.to(n, { opacity: 1, y: 0, duration: 0.3, overwrite: true });
    }
  });
  // Head Spa : les numéros des 4 étapes s'allument l'un après l'autre
  ScrollTrigger.batch('.etape__numero', {
    start: 'top 88%',
    once: true,
    onEnter: (lot) => gsap.from(lot, { scale: 0.6, duration: 0.8, ease: 'back.out(2)', stagger: 0.15, delay: 0.2 }),
  });
}

export function activerAnimations() {
  const main = document.querySelector('main');
  const mm = gsap.matchMedia();

  // Fil doré : ordinateur uniquement (tracé complet et immobile en mouvement réduit)
  mm.add(ORDINATEUR, () => creerFil(main));

  // Ornements et apparitions : seulement si le mouvement est autorisé
  mm.add(MOUVEMENT_OK, () => {
    dessinerOrnements();
    faireApparaitre();
  });

  // Les polices et les photos changent les hauteurs : on remet les déclencheurs à jour
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
}
