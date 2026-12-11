import { describe, it, expect } from 'vitest';
import { construireChemin, construireSegments, echantillonner, pointALaHauteur } from '../src/js/fil-dore.js';

// Relit les points d'arrivée des courbes du chemin
const points = (d) => {
  const nombres = d.match(/-?\d+(\.\d+)?/g).map(Number);
  const res = [[nombres[0], nombres[1]]];
  for (let i = 2; i + 5 < nombres.length + 1; i += 6) res.push([nombres[i + 4], nombres[i + 5]]);
  return res;
};

// Point d'une courbe de Bézier cubique (pour vérifier le tracé réel, pas seulement les points d'arrivée)
const bezier = (p0, p1, p2, p3, t) => {
  const u = 1 - t;
  return [0, 1].map((k) => u * u * u * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t * t * t * p3[k]);
};
const echantillons = (d) => {
  const n = d.match(/-?\d+(\.\d+)?/g).map(Number);
  const res = [];
  let p0 = [n[0], n[1]];
  for (let i = 2; i + 5 < n.length + 1; i += 6) {
    const p1 = [n[i], n[i + 1]];
    const p2 = [n[i + 2], n[i + 3]];
    const p3 = [n[i + 4], n[i + 5]];
    for (let t = 0; t <= 1; t += 0.02) res.push(bezier(p0, p1, p2, p3, t));
    p0 = p3;
  }
  return res;
};

describe('construireSegments', () => {
  // Zone de 1440 px de large, contenu entre x = 120 et x = 1320.
  // Espaces vides (sans contenu) : 0–60, 900–1020, 1800–1920, 2600–2660 (trop court), 4000–4120
  const p = {
    largeur: 1440,
    hauteur: 6000,
    marge: 120,
    traversees: [[0, 60], [900, 1020], [1800, 1920], [2600, 2660], [4000, 4120]],
  };

  it('part du centre, en haut (là où finit le fil de l’intro)', () => {
    expect(construireSegments(p)[0]).toMatch(/^M 720 0 /);
  });

  it('un segment par traversée, bout à bout', () => {
    const segs = construireSegments(p);
    expect(segs).toHaveLength(5); // départ + 3 traversées + fin
    for (let i = 1; i < segs.length; i++) {
      expect(points(segs[i])[0]).toEqual(points(segs[i - 1]).at(-1));
    }
  });

  it('descend toujours et va jusqu’en bas', () => {
    const pts = points(construireChemin(p));
    for (let i = 1; i < pts.length; i++) expect(pts[i][1]).toBeGreaterThan(pts[i - 1][1]);
    expect(pts.at(-1)[1]).toBe(6000);
  });

  it('ne touche jamais le contenu : il ne quitte les marges que dans les espaces vides', () => {
    const libres = p.traversees.filter(([a, b]) => b - a >= 90 || a === 0);
    for (const [x, y] of echantillons(construireChemin(p))) {
      const dansMarge = x <= 120 || x >= 1320;
      const dansVide = libres.some(([a, b]) => y >= a - 0.5 && y <= b + 0.5);
      expect(dansMarge || dansVide, `point (${x.toFixed(0)}, ${y.toFixed(0)})`).toBe(true);
    }
  });

  it('change de côté à chaque espace vide assez grand, pas dans les trop courts', () => {
    const pts = points(construireChemin(p));
    const gauche = (y) => pts.find((pt) => pt[1] >= y)[0] < 720;
    expect(gauche(500)).toBe(true);
    expect(gauche(1500)).toBe(false);
    expect(gauche(2400)).toBe(true);
    expect(gauche(3000)).toBe(true); // 2600–2660 : trop court, on reste à gauche
    expect(gauche(5000)).toBe(false);
  });

  it('fonctionne avec une marge étroite (écran de 1280 px)', () => {
    const d = construireChemin({ ...p, largeur: 1280, marge: 40 });
    expect(d).not.toMatch(/NaN/);
  });
});

describe('pointe du fil', () => {
  // Droite de (0,0) à (30,40) : longueur 50
  const table = echantillonner((l) => ({ x: (l * 3) / 5, y: (l * 4) / 5 }), 50, 2);

  it('échantillons serrés (2 px au plus)', () => {
    for (let i = 1; i < table.l.length; i++) expect(table.l[i] - table.l[i - 1]).toBeLessThanOrEqual(2);
  });

  it('position exacte entre deux échantillons (interpolation, pas de saut)', () => {
    const pt = pointALaHauteur(table, 13);
    expect(pt.l).toBeCloseTo(16.25, 6);
    expect(pt.x).toBeCloseTo(9.75, 6);
  });

  it('avance de façon régulière quand on fait défiler pixel par pixel', () => {
    let precedent = pointALaHauteur(table, 0).l;
    for (let h = 0.25; h <= 40; h += 0.25) {
      const l = pointALaHauteur(table, h).l;
      expect(l - precedent).toBeCloseTo(0.3125, 6);
      precedent = l;
    }
  });

  it('bornes : vide avant, plein après', () => {
    expect(pointALaHauteur(table, -10).l).toBe(0);
    expect(pointALaHauteur(table, 100).l).toBe(50);
  });
});
