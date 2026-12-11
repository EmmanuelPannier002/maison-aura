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
import { construireSegments, echantillonner, pointALaHauteur } from './fil-dore.js';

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
// Les blocs colorés (avis en sombre, carte cadeau en terracotta) passent PAR-DESSUS le fil :
// il glisse derrière eux et ne change jamais de marge à leur hauteur.
const BLOCS_OPAQUES = '.avis, .offrir';

function creerFil(main) {
  const premiere = document.querySelector('#manifeste');
  const derniere = document.querySelector('.autre-salon');
  if (!premiere || !derniere) return () => {};
  const sections = [...main.querySelectorAll(':scope > section')];
  const zoneSections = sections.slice(sections.indexOf(premiere), sections.indexOf(derniere) + 1);

  const svg = document.createElementNS(NS, 'svg');
  svg.classList.add('fil-dore');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.innerHTML = `<defs><radialGradient id="fil-dore-halo">
      <stop offset="0" stop-color="#E3CB92" stop-opacity="0.75" />
      <stop offset="0.45" stop-color="#E3CB92" stop-opacity="0.25" />
      <stop offset="1" stop-color="#E3CB92" stop-opacity="0" />
    </radialGradient></defs>`;
  const groupeTraces = document.createElementNS(NS, 'g');
  const halo = document.createElementNS(NS, 'circle');
  halo.classList.add('fil-dore__halo');
  halo.setAttribute('r', '14');
  halo.setAttribute('fill', 'url(#fil-dore-halo)');
  const pointe = document.createElementNS(NS, 'circle');
  pointe.classList.add('fil-dore__pointe');
  pointe.setAttribute('r', '2.6');
  svg.append(groupeTraces, halo, pointe);
  main.prepend(svg);

  const reduit = matchMedia(MOUVEMENT_REDUIT).matches;
  let segments = []; // { trace, table, y0, y1, decalage }
  let origine = 0; // haut du fil dans la page
  let hauteurEcran = innerHeight;
  let dernierY = NaN;
  let pointeVisible = null;

  // Tout ce qui demande de mesurer la page est fait ici, une fois (et à chaque changement de taille)
  function mesurer() {
    const yPage = (el) => {
      const b = el.getBoundingClientRect();
      return { haut: b.top + scrollY, bas: b.bottom + scrollY, gauche: b.left, droite: b.right };
    };
    const largeur = main.clientWidth;
    const debut = yPage(premiere).haut;
    const fin = yPage(derniere).bas;
    origine = debut;
    hauteurEcran = innerHeight;

    // Obstacles : le contenu de chaque section ; les blocs colorés en entier
    const obstacles = [];
    let marge = largeur / 2;
    for (const section of zoneSections) {
      if (section.matches(BLOCS_OPAQUES)) {
        obstacles.push(yPage(section));
        continue;
      }
      for (const enfant of section.children) {
        if (!enfant.getClientRects().length) continue;
        const b = yPage(enfant);
        obstacles.push(b);
        marge = Math.min(marge, b.gauche, largeur - b.droite);
      }
    }
    obstacles.sort((a, b) => a.haut - b.haut);
    // Espaces vides entre deux contenus = endroits où le fil peut traverser
    const traversees = [];
    let bas = debut;
    for (const o of obstacles) {
      if (o.haut > bas) traversees.push([bas - debut, o.haut - debut]);
      bas = Math.max(bas, o.bas);
    }

    const hauteur = fin - debut;
    const chemins = construireSegments({ largeur, hauteur, marge: Math.max(24, marge), traversees });
    svg.style.top = `${debut - main.getBoundingClientRect().top - scrollY}px`;
    svg.setAttribute('width', largeur);
    svg.setAttribute('height', hauteur);
    svg.setAttribute('viewBox', `0 0 ${largeur} ${hauteur}`);

    groupeTraces.replaceChildren();
    segments = chemins.map((d) => {
      const trace = document.createElementNS(NS, 'path');
      trace.classList.add('fil-dore__trace');
      trace.setAttribute('d', d);
      groupeTraces.append(trace);
      const longueur = trace.getTotalLength();
      trace.style.strokeDasharray = `${longueur} ${longueur + 2}`;
      const table = echantillonner((l) => trace.getPointAtLength(l), longueur, 2);
      return { trace, table, longueur, y0: table.y[0], y1: table.y[table.y.length - 1], decalage: NaN };
    });
    dernierY = NaN;
    tic();
  }

  // Applique un état à un segment, seulement s'il a changé (aucune écriture inutile)
  function regler(seg, decalage) {
    if (Math.abs(seg.decalage - decalage) < 0.05) return;
    seg.decalage = decalage;
    seg.trace.style.strokeDashoffset = decalage;
  }

  // À chaque image : la pointe suit exactement une ligne située aux deux tiers de l'écran.
  // Aucun lissage, aucune mesure de la page : seulement scrollY et des valeurs en cache.
  function tic() {
    const y = scrollY;
    if (y === dernierY) return;
    dernierY = y;
    const h = reduit ? Infinity : y + hauteurEcran * 0.66 - origine;
    let point = null;
    for (const seg of segments) {
      if (h >= seg.y1) regler(seg, 0); // au-dessus : plein
      else if (h <= seg.y0) regler(seg, seg.longueur); // en dessous : vide
      else {
        point = pointALaHauteur(seg.table, h);
        regler(seg, seg.longueur - point.l);
      }
    }
    if (point) {
      halo.setAttribute('cx', point.x);
      halo.setAttribute('cy', point.y);
      pointe.setAttribute('cx', point.x);
      pointe.setAttribute('cy', point.y);
    }
    if (pointeVisible !== !!point) {
      pointeVisible = !!point;
      svg.classList.toggle('fil-dore--pointe', pointeVisible);
    }
  }
  gsap.ticker.add(tic);

  // La page change de taille (accordéons, filtres, polices, photos…) : on remesure
  let attente = 0;
  const remesurer = () => {
    cancelAnimationFrame(attente);
    attente = requestAnimationFrame(mesurer);
  };
  const observateur = new ResizeObserver(remesurer);
  observateur.observe(main);
  addEventListener('resize', remesurer);
  mesurer();

  return () => {
    gsap.ticker.remove(tic);
    removeEventListener('resize', remesurer);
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
