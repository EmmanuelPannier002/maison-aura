// Tests « Ouvert / Fermé ». Les dates sont données en UTC, le calcul se fait en heure de Paris.
import { describe, it, expect } from 'vitest';
import { statut, heureDeParis, formatHeure } from '../src/js/horaires.js';

// Hiver : Paris = UTC + 1. Le mardi 8 décembre 2026.
const hiver = (jourDuMois, hhmm) => new Date(`2026-12-${String(jourDuMois).padStart(2, '0')}T${hhmm}:00Z`);

describe('heureDeParis()', () => {
  it('convertit en heure de Paris (hiver, UTC+1)', () => {
    expect(heureDeParis(hiver(8, '09:00'))).toEqual({ jour: 2, minutes: 10 * 60 });
  });
  it('convertit en heure de Paris (été, UTC+2)', () => {
    // mardi 6 juillet 2027, 08:30 UTC = 10:30 à Paris
    expect(heureDeParis(new Date('2027-07-06T08:30:00Z'))).toEqual({ jour: 2, minutes: 10 * 60 + 30 });
  });
  it('change de jour à minuit heure de Paris', () => {
    // dimanche 13 déc. 23:30 UTC = lundi 14 déc. 00:30 à Paris
    expect(heureDeParis(hiver(13, '23:30')).jour).toBe(1);
  });
});

describe('statut()', () => {
  it('mardi 10 h → ouvert jusqu’à 19 h', () => {
    const s = statut(hiver(8, '09:00'));
    expect(s.ouvert).toBe(true);
    expect(s.texte).toBe('Ouvert maintenant · jusqu’à 19 h');
  });
  it('mardi 19 h pile → fermé, ouvre demain à 9 h', () => {
    const s = statut(hiver(8, '18:00'));
    expect(s.ouvert).toBe(false);
    expect(s.texte).toBe('Fermé · ouvre demain à 9 h');
  });
  it('lundi 9 h → fermé, ouvre aujourd’hui à 10 h 30', () => {
    expect(statut(hiver(7, '08:00')).texte).toBe('Fermé · ouvre aujourd’hui à 10 h 30');
  });
  it('samedi 18 h → fermé, ouvre lundi à 10 h 30', () => {
    expect(statut(hiver(12, '17:00')).texte).toBe('Fermé · ouvre lundi à 10 h 30');
  });
  it('dimanche → fermé, ouvre demain à 10 h 30', () => {
    expect(statut(hiver(13, '11:00')).texte).toBe('Fermé · ouvre demain à 10 h 30');
  });
  it('samedi 8 h → ouvert jusqu’à 17 h 30', () => {
    expect(statut(hiver(12, '07:00')).texte).toBe('Ouvert maintenant · jusqu’à 17 h 30');
  });
});

describe('formatHeure()', () => {
  it('au format français', () => {
    expect(formatHeure('09:00')).toBe('9 h');
    expect(formatHeure('10:30')).toBe('10 h 30');
  });
});
