// ==========================================================
// Le fil doré : calcul du tracé (fonction pure, testée).
// Il part du centre (là où finit le fil de l'intro), file dans la marge
// de gauche en ondulant doucement, puis traverse vers l'autre marge
// à chaque changement de section (dans l'espace vide entre deux sections).
// Toutes les courbes ont des tangentes verticales : le tracé reste lisse
// et descend toujours (pratique pour savoir quelle longueur tracer).
// ==========================================================

const r = (v) => Math.round(v * 10) / 10;

// Courbe douce d'un point à un autre, en descendant
const courbe = ([x1, y1], [x2, y2]) => {
  const dy = (y2 - y1) / 2;
  return `C ${r(x1)} ${r(y1 + dy)}, ${r(x2)} ${r(y2 - dy)}, ${r(x2)} ${r(y2)}`;
};

/**
 * @param {{ largeur: number, hauteur: number, marge: number, limites: number[] }} p
 *   largeur/hauteur de la zone, marge = largeur de la marge latérale,
 *   limites = hauteurs (depuis le haut de la zone) où commence chaque nouvelle section
 * @returns {string} l'attribut « d » du chemin SVG
 */
export function construireChemin({ largeur, hauteur, marge, limites }) {
  const cotes = [marge / 2, largeur - marge / 2];
  const onde = Math.min(marge * 0.16, 14); // amplitude de l'ondulation
  const PAS = 260; // une ondulation tous les 260 px
  const TRAVERSEE = 70; // demi-hauteur de la traversée d'une marge à l'autre

  const points = [[largeur / 2, 0]];
  let cote = 0;
  let y = Math.min(110, hauteur / 4);
  points.push([cotes[cote], y]);

  const etapes = [...limites.filter((l) => l > y + TRAVERSEE && l < hauteur - TRAVERSEE).sort((a, b) => a - b), hauteur];
  for (const limite of etapes) {
    const fin = limite === hauteur ? hauteur : limite - TRAVERSEE;
    // ondulation le long de la marge jusqu'à la prochaine section
    const n = Math.max(1, Math.round((fin - y) / PAS));
    const pas = (fin - y) / n;
    for (let i = 1; i <= n; i++) {
      const decalage = i === n ? 0 : (i % 2 ? 1 : -1) * onde;
      points.push([cotes[cote] + decalage, y + pas * i]);
    }
    y = fin;
    if (limite !== hauteur) {
      cote = 1 - cote; // traversée vers l'autre marge
      y = limite + TRAVERSEE;
      points.push([cotes[cote], y]);
    }
  }

  let d = `M ${r(points[0][0])} ${r(points[0][1])}`;
  for (let i = 1; i < points.length; i++) d += ` ${courbe(points[i - 1], points[i])}`;
  return d;
}
