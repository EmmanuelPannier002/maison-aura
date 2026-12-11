// ==========================================================
// Le fil doré : calcul du tracé (fonctions pures, testées).
// Il part du centre (là où finit le fil de l'intro), file dans une marge
// en ondulant doucement, et ne passe d'une marge à l'autre que dans les
// espaces vides entre deux contenus (« traversées », mesurées sur la page).
// Toutes les courbes ont des tangentes verticales : le tracé reste lisse
// et descend toujours (pratique pour savoir quelle longueur tracer).
// Le tracé est découpé en segments (un par traversée) : seul le segment
// visible à l'écran est redessiné pendant le défilement.
// ==========================================================

const r = (v) => Math.round(v * 10) / 10;

// Courbe douce d'un point à un autre, en descendant
const courbe = ([x1, y1], [x2, y2]) => {
  const dy = (y2 - y1) / 2;
  return `C ${r(x1)} ${r(y1 + dy)}, ${r(x2)} ${r(y2 - dy)}, ${r(x2)} ${r(y2)}`;
};

const versChemin = (points) => {
  let d = `M ${r(points[0][0])} ${r(points[0][1])}`;
  for (let i = 1; i < points.length; i++) d += ` ${courbe(points[i - 1], points[i])}`;
  return d;
};

export const PAS_ONDE = 260; // une ondulation tous les 260 px
export const TRAVERSEE_MIN = 90; // en dessous, l'espace vide est trop court : on reste du même côté

/**
 * @param {{ largeur: number, hauteur: number, marge: number, traversees: Array<[number, number]> }} p
 *   largeur/hauteur de la zone, marge = largeur de la marge latérale (sans contenu),
 *   traversees = espaces vides [haut, bas] (depuis le haut de la zone) où le fil peut changer de marge.
 *   La première traversée, si elle commence à 0, sert à descendre du centre vers la marge.
 * @returns {string[]} un chemin SVG (« d ») par segment, bout à bout
 */
export function construireSegments({ largeur, hauteur, marge, traversees }) {
  const cotes = [marge / 2, largeur - marge / 2];
  const onde = Math.min(marge * 0.16, 14); // amplitude de l'ondulation
  const zones = traversees
    .filter(([a, b]) => b - a >= TRAVERSEE_MIN || a <= 0)
    .filter(([a, b]) => a >= 0 && b <= hauteur && b > a)
    .sort((x, y) => x[0] - y[0]);

  const segments = [];
  let cote = 0;
  let courant;

  // Départ : du centre vers la marge de gauche
  if (zones[0] && zones[0][0] <= 0) {
    const [, bas] = zones.shift();
    segments.push([[largeur / 2, 0], [cotes[cote], bas]]);
    courant = [cotes[cote], bas];
  } else {
    const bas = Math.min(110, hauteur / 4);
    segments.push([[largeur / 2, 0], [cotes[cote], bas]]);
    courant = [cotes[cote], bas];
  }

  // Ondulation le long de la marge, de y jusqu'à fin
  const longerMarge = (points, fin) => {
    const y = points.at(-1)[1];
    const n = Math.max(1, Math.round((fin - y) / PAS_ONDE));
    const pas = (fin - y) / n;
    for (let i = 1; i <= n; i++) {
      const decalage = i === n ? 0 : (i % 2 ? 1 : -1) * onde;
      points.push([cotes[cote] + decalage, y + pas * i]);
    }
  };

  for (const [haut, bas] of zones) {
    if (haut < courant[1]) continue;
    const points = [courant];
    if (haut > courant[1]) longerMarge(points, haut);
    cote = 1 - cote; // traversée vers l'autre marge, dans l'espace vide
    points.push([cotes[cote], bas]);
    segments.push(points);
    courant = points.at(-1);
  }
  const fin = [courant];
  if (hauteur > courant[1]) longerMarge(fin, hauteur);
  if (fin.length > 1) segments.push(fin);

  return segments.map(versChemin);
}

// Tout le tracé en un seul chemin (pratique pour les tests)
export function construireChemin(p) {
  return construireSegments(p)
    .map((d, i) => (i === 0 ? d : d.replace(/^M [^C]+/, '')))
    .join(' ')
    .replace(/\s+/g, ' ');
}

/**
 * Table de correspondance « hauteur → longueur tracée » d'un segment,
 * échantillonnée finement (tous les 2 px), puis lue avec interpolation linéaire.
 * @param {(l: number) => {x: number, y: number}} pointA  par ex. (l) => path.getPointAtLength(l)
 */
export function echantillonner(pointA, longueur, pas = 2) {
  const n = Math.max(1, Math.ceil(longueur / pas));
  const l = new Float64Array(n + 1);
  const x = new Float64Array(n + 1);
  const y = new Float64Array(n + 1);
  for (let i = 0; i <= n; i++) {
    l[i] = Math.min(longueur, i * pas);
    const p = pointA(l[i]);
    x[i] = p.x;
    y[i] = p.y;
  }
  return { l, x, y, longueur };
}

// Position exacte de la pointe pour une hauteur donnée (interpolation entre deux échantillons)
export function pointALaHauteur(table, h) {
  const { l, x, y } = table;
  const dernier = y.length - 1;
  if (h <= y[0]) return { l: 0, x: x[0], y: y[0] };
  if (h >= y[dernier]) return { l: l[dernier], x: x[dernier], y: y[dernier] };
  let bas = 0;
  let haut = dernier;
  while (haut - bas > 1) {
    const m = (bas + haut) >> 1;
    if (y[m] < h) bas = m;
    else haut = m;
  }
  const t = y[haut] === y[bas] ? 0 : (h - y[bas]) / (y[haut] - y[bas]);
  return { l: l[bas] + t * (l[haut] - l[bas]), x: x[bas] + t * (x[haut] - x[bas]), y: h };
}
