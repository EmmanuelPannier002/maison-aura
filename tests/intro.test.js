import { describe, it, expect } from 'vitest';
import { etatIntro, rampe } from '../src/js/intro-etat.js';

describe('rampe', () => {
  it('reste bornée entre 0 et 1', () => {
    expect(rampe(0, 0.2, 0.4)).toBe(0);
    expect(rampe(0.3, 0.2, 0.4)).toBeCloseTo(0.5);
    expect(rampe(1, 0.2, 0.4)).toBe(1);
  });
});

describe('etatIntro', () => {
  it('au départ : la façade seule, le titre visible, rien d’autre', () => {
    const e = etatIntro(0);
    expect(e.images.facade).toEqual({ opacite: 1, echelle: 1, flou: 0 });
    expect(e.images.accueil.opacite).toBe(0);
    expect(e.images.salon.opacite).toBe(0);
    expect(e.titre).toBe(1);
    expect(e.lignes).toBe(1);
    expect(e.bienvenue).toBe(0);
    expect(e.fil).toBe(0);
  });

  it('à mi-parcours : l’accueil et « Bienvenue » sont pleinement visibles', () => {
    const e = etatIntro(0.5);
    expect(e.images.accueil.opacite).toBe(1);
    expect(e.bienvenue).toBe(1);
    expect(e.titre).toBe(0);
    expect(e.images.salon.opacite).toBe(0);
  });

  it('à la fin : le salon est affiché et le fil doré est tracé', () => {
    const e = etatIntro(1);
    expect(e.images.salon.opacite).toBe(1);
    expect(e.bienvenue).toBe(0);
    expect(e.fil).toBe(1);
  });

  it('mouvement réduit : des fondus seulement, jamais de zoom ni de flou', () => {
    for (let p = 0; p <= 1; p += 0.05) {
      const e = etatIntro(p, { zoom: false });
      for (const image of Object.values(e.images)) {
        expect(image.echelle).toBe(1);
        expect(image.flou).toBe(0);
      }
    }
  });

  it('les valeurs restent dans des bornes sûres, même hors de [0, 1]', () => {
    for (const p of [-1, 0, 0.13, 0.37, 0.61, 0.93, 1, 2]) {
      const e = etatIntro(p);
      for (const v of [e.titre, e.lignes, e.indice, e.bienvenue, e.fil]) {
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(1);
      }
      for (const image of Object.values(e.images)) {
        expect(image.echelle).toBeGreaterThanOrEqual(1);
        expect(image.echelle).toBeLessThan(2);
      }
    }
  });
});
