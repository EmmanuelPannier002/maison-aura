import { describe, it, expect } from 'vitest';
import { construireChemin } from '../src/js/fil-dore.js';

// Relit les points d'arrivée des courbes du chemin
const points = (d) => {
  const nombres = d.match(/-?\d+(\.\d+)?/g).map(Number);
  const res = [[nombres[0], nombres[1]]];
  for (let i = 2; i + 5 < nombres.length + 1; i += 6) res.push([nombres[i + 4], nombres[i + 5]]);
  return res;
};

describe('construireChemin', () => {
  const p = { largeur: 1440, hauteur: 6000, marge: 120, limites: [900, 1800, 2600, 4000, 5200] };

  it('part du centre, en haut (là où finit le fil de l’intro)', () => {
    expect(construireChemin(p)).toMatch(/^M 720 0 /);
  });

  it('descend toujours et va jusqu’en bas', () => {
    const pts = points(construireChemin(p));
    for (let i = 1; i < pts.length; i++) expect(pts[i][1]).toBeGreaterThan(pts[i - 1][1]);
    expect(pts.at(-1)[1]).toBe(6000);
  });

  it('reste dans les marges, sauf pour traverser', () => {
    const pts = points(construireChemin(p)).slice(1);
    for (const [x] of pts) expect(x < 120 || x > 1320).toBe(true);
  });

  it('change de côté à chaque nouvelle section', () => {
    const pts = points(construireChemin(p));
    const cote = (y) => pts.find((pt) => pt[1] >= y)[0] < 720;
    expect(cote(800)).toBe(true); // première section : à gauche
    expect(cote(1000)).toBe(false); // deuxième : à droite
    expect(cote(1900)).toBe(true);
  });

  it('fonctionne avec une marge étroite (écran de 1024 px)', () => {
    const d = construireChemin({ ...p, largeur: 1024, marge: 34 });
    expect(d).not.toMatch(/NaN/);
  });
});
