import { describe, expect, it } from 'vitest';
import { nomPhotoEquipe, photoConnue, IMAGES, largeursDe, LARGEUR_MAX } from '../src/data/images.js';
import { photoAVenir } from '../src/js/photo-a-venir.js';
import { extrait } from '../src/js/contenu.js';

describe('photos', () => {
  it('nom de fichier attendu pour chaque membre de l’équipe', () => {
    expect(nomPhotoEquipe('Caëcilie')).toBe('equipe-caecilie');
    expect(nomPhotoEquipe('Maëla')).toBe('equipe-maela');
    expect(nomPhotoEquipe('Zélia')).toBe('equipe-zelia');
  });
  it('seules les photos prévues sont prises par le script', () => {
    expect(photoConnue('facade')).toBe(true);
    expect(photoConnue('signature-textures')).toBe(true);
    expect(photoConnue('equipe-julie')).toBe(true);
    expect(photoConnue('facade-depth')).toBe(false);
    expect(photoConnue('brouillon')).toBe(false);
  });
  it('les 5 photos du salon ont une taille lue dans les fichiers, sans agrandissement', () => {
    for (const nom of ['facade', 'accueil-boutique', 'interieur-miroirs', 'bacs-shampoing', 'veranda-salon']) {
      const image = IMAGES[nom];
      expect(image.largeur).toBeGreaterThan(0);
      expect(image.largeur).toBeLessThanOrEqual(LARGEUR_MAX);
      expect(largeursDe(nom).at(-1)).toBe(image.largeur);
      expect(image.alt).not.toBe('');
    }
  });
  it('le cadre « Photo à venir » est décrit pour les lecteurs d’écran', () => {
    const html = photoAVenir('Photo de Julie à venir', 'membre__photo');
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="Photo de Julie à venir"');
    expect(html).toContain('class="photo-a-venir membre__photo"');
  });
});

describe('avis', () => {
  it('un extrait ne dépasse jamais 200 caractères et ne coupe pas un mot', () => {
    const long = 'mot '.repeat(80);
    const e = extrait(long);
    expect(e.length).toBeLessThanOrEqual(200);
    expect(e.endsWith('mot…')).toBe(true);
    expect(extrait('Court.')).toBe('Court.');
  });
});
