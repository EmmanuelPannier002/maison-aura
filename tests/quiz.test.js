// Tests de la logique du questionnaire. Lancer : npm test
import { describe, it, expect } from 'vitest';
import { recommander, QUESTIONS } from '../src/js/quiz.js';
import { lienPlanity, prestations } from '../src/data/prestations.js';

const textures = QUESTIONS[0].choix.map((c) => c.valeur);
const longueurs = QUESTIONS[1].choix.map((c) => c.valeur);
const envies = QUESTIONS[2].choix.map((c) => c.valeur);

// Une prestation « valide » : elle existe dans prestations.js et a un lien Planity
function verifierPrestation(p) {
  expect(p, 'prestation manquante').toBeTruthy();
  expect(prestations).toContain(p);
  expect(lienPlanity(p)).toMatch(/^https:\/\/www\.planity\.com\/[a-z0-9-]+$/);
}

describe('recommander() — toutes les combinaisons', () => {
  for (const texture of textures) {
    for (const longueur of longueurs) {
      for (const envie of envies) {
        it(`${texture} · ${longueur} · ${envie}`, () => {
          const r = recommander(texture, longueur, envie);
          verifierPrestation(r.principale);
          if (r.complement) verifierPrestation(r.complement);
          expect(r.alternatives.length).toBeGreaterThanOrEqual(1);
          expect(r.alternatives.length).toBeLessThanOrEqual(2);
          r.alternatives.forEach(verifierPrestation);
          expect(r.alternatives).not.toContain(r.principale);
        });
      }
    }
  }
});

describe('recommander() — cas précis', () => {
  it('« Je ne sais pas » → consultation, sans même connaître la longueur', () => {
    expect(recommander('inconnue').principale.id).toBe('consultation-sur-place');
    expect(recommander('inconnue').alternatives[0].id).toBe('consultation-visio');
  });

  it('coiffage : la prestation exacte pour la texture et la longueur', () => {
    expect(recommander('lisses', 'courts', 'coiffer').principale.id).toBe('lisses-brushing-courts');
    expect(recommander('crepus', 'milong-epais', 'coiffer').principale.prix).toBe(115);
  });

  it('Head Spa : bon prix + supplément Soin bot proposé', () => {
    const r = recommander('crepus', 'milong-epais', 'detente');
    expect(r.principale.id).toBe('headspa-crepus-milong-epais');
    expect(r.principale.prix).toBe(158.4);
    expect(r.complement.id).toBe('supplement-soin-bot');
  });

  it('réparer, cheveux lisses courts → Soin bot seul', () => {
    expect(recommander('lisses', 'courts', 'reparer').principale.famille).toBe('soin-bot');
  });

  it('réparer, cheveux bouclés → Head Spa + supplément (pas de Soin bot seul listé)', () => {
    const r = recommander('boucles', 'courts', 'reparer');
    expect(r.principale.famille).toBe('head-spa');
    expect(r.complement.id).toBe('supplement-soin-bot');
  });

  it('Métamorphose selon la texture', () => {
    expect(recommander('lisses', 'courts', 'transformer').principale.prix).toBe(389);
    expect(recommander('boucles', 'courts', 'transformer').principale.prix).toBe(409);
    expect(recommander('crepus', 'courts', 'transformer').principale.prix).toBe(539);
  });
});
