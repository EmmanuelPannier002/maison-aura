// Tests des filtres de la carte des prestations
import { describe, it, expect } from 'vitest';
import { filtrer, filtrePourFamille, FILTRES_FAMILLE, FILTRES_TEXTURE } from '../src/js/prestations.js';
import { prestations } from '../src/data/prestations.js';

const compter = (groupes) => groupes.reduce((n, g) => n + g.prestations.length, 0);

describe('filtrer()', () => {
  it('sans filtre : toutes les prestations', () => {
    expect(compter(filtrer())).toBe(prestations.length);
  });

  it('Head Spa + crépus : les 4 Head Spa crépus', () => {
    const g = filtrer({ famille: 'head-spa', texture: 'crepus' });
    expect(g).toHaveLength(1);
    expect(g[0].prestations.map((p) => p.prix)).toEqual([99, 113.5, 128.7, 158.4]);
  });

  it('une texture garde les prestations « toutes textures »', () => {
    const ids = filtrer({ texture: 'boucles' }).flatMap((g) => g.prestations.map((p) => p.id));
    expect(ids).toContain('colorimetrie-signature');
    expect(ids).not.toContain('lisses-brushing-courts');
  });

  it('chaque prestation appartient à une pilule', () => {
    const couvertes = Object.values(FILTRES_FAMILLE).flatMap((f) => f.familles ?? []);
    prestations.forEach((p) => expect(couvertes).toContain(p.famille));
  });

  it('aucune combinaison de filtres ne donne une carte vide', () => {
    for (const famille of Object.keys(FILTRES_FAMILLE)) {
      for (const texture of Object.keys(FILTRES_TEXTURE)) {
        expect(compter(filtrer({ famille, texture })), `${famille} × ${texture}`).toBeGreaterThan(0);
      }
    }
  });

  it('famille → pilule', () => {
    expect(filtrePourFamille('colorimetrie')).toBe('couleur');
    expect(filtrePourFamille('metamorphose')).toBe('metamorphose');
  });
});
