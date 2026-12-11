import { describe, it, expect } from 'vitest';
import { etatSeuil, rampe, CADRAGES } from '../src/js/intro-etat.js';
import { versionIntro } from '../src/js/intro.js';
import { IMAGES } from '../src/data/images.js';

describe('rampe', () => {
  it('reste bornée entre 0 et 1', () => {
    expect(rampe(0, 0.2, 0.4)).toBe(0);
    expect(rampe(0.3, 0.2, 0.4)).toBeCloseTo(0.5);
    expect(rampe(1, 0.2, 0.4)).toBe(1);
  });
});

describe('etatSeuil', () => {
  it('au départ : la façade, le titre, aucun « Bienvenue », rubans séparés', () => {
    const e = etatSeuil(0);
    expect(e).toMatchObject({ titre: 1, recul: 0, approche: 0, franchir: 0, photo: 0, photoOpacite: 1, bienvenue: 0, convergence: 0, defiler: 1 });
  });

  it('à la fin : arche franchie, un seul fil doré, plus de photo ni de titre', () => {
    const e = etatSeuil(1);
    expect(e).toMatchObject({ titre: 0, recul: 1, approche: 1, franchir: 1, photo: 2, photoOpacite: 0, bienvenue: 0, convergence: 1 });
  });

  it('les photos se suivent dans l’ordre façade → accueil → salon', () => {
    let precedent = -1;
    for (let p = 0; p <= 1; p += 0.01) {
      const { photo } = etatSeuil(p);
      expect(photo).toBeGreaterThanOrEqual(precedent);
      precedent = photo;
    }
    expect(etatSeuil(0.35).photo).toBeCloseTo(1);
  });

  it('« Bienvenue » apparaît pendant la traversée, jamais en même temps que le titre', () => {
    for (let p = 0; p <= 1; p += 0.01) {
      const e = etatSeuil(p);
      expect(e.bienvenue > 0 && e.titre > 0).toBe(false);
    }
    expect(etatSeuil(0.3).bienvenue).toBe(1);
  });

  it('la photo est encore là tant que les fondus ne sont pas finis', () => {
    for (let p = 0; p <= 0.58; p += 0.01) expect(etatSeuil(p).photoOpacite).toBe(1);
    expect(etatSeuil(0.53).photo).toBe(2);
  });

  it('chaque cadrage reste dans la photo (aucun bord vide)', () => {
    const ratioArche = 0.64;
    for (const [nom, { zoom, centre }] of Object.entries(CADRAGES)) {
      const { largeur, hauteur } = IMAGES[nom];
      const ratio = largeur / hauteur;
      // part de la photo visible (la photo, plus large que l'arche, est calée sur la hauteur)
      const visibleH = 1 / zoom;
      const visibleL = (ratioArche / ratio) / zoom;
      expect(centre[1] - visibleH / 2, nom).toBeGreaterThanOrEqual(0);
      expect(centre[1] + visibleH / 2, nom).toBeLessThanOrEqual(1.0001);
      expect(centre[0] - visibleL / 2, nom).toBeGreaterThanOrEqual(0);
      expect(centre[0] + visibleL / 2, nom).toBeLessThanOrEqual(1);
    }
  });
});

describe('versionIntro', () => {
  const base = { reduit: false, webgl2: true, coeurs: 8, memoire: 8 };
  it('3D par défaut sur un appareil récent', () => expect(versionIntro(base)).toBe('3d'));
  it('fixe avec « mouvement réduit »', () => expect(versionIntro({ ...base, reduit: true })).toBe('fixe'));
  it('fixe sans WebGL 2', () => expect(versionIntro({ ...base, webgl2: false })).toBe('fixe'));
  it('fixe sur un appareil très faible', () => expect(versionIntro({ ...base, coeurs: 2 })).toBe('fixe'));
  it('forçable pour les tests', () => {
    expect(versionIntro({ ...base, force: 'fixe' })).toBe('fixe');
    expect(versionIntro({ ...base, reduit: true, force: '3d' })).toBe('3d');
  });
});
