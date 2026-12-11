// Configuration de Vite (le serveur de développement + l'outil de build).
import { defineConfig } from 'vite';
import { salon, adresseComplete } from './src/data/salon.js';
import { srcset, srcSecours, balisePhoto, photoDisponible, IMAGES } from './src/data/images.js';
import { photoAVenir } from './src/js/photo-a-venir.js';

const JOURS_SCHEMA = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// Fiche « HairSalon » lue par Google (prête pour le lancement), fabriquée à partir de salon.js
function ficheGoogle(url) {
  return {
    '@context': 'https://schema.org',
    '@type': 'HairSalon',
    name: `${salon.nom} ${salon.signature}`,
    url,
    image: `${url}${srcSecours('facade', '')}`,
    telephone: salon.telephoneLien.replace('tel:', ''),
    address: {
      '@type': 'PostalAddress',
      streetAddress: salon.adresse.rue,
      postalCode: salon.adresse.codePostal,
      addressLocality: salon.adresse.ville,
      addressRegion: salon.adresse.region,
      addressCountry: 'FR',
    },
    openingHoursSpecification: salon.horaires
      .map((h, jour) => h && { '@type': 'OpeningHoursSpecification', dayOfWeek: JOURS_SCHEMA[jour], opens: h.ouverture, closes: h.fermeture })
      .filter(Boolean),
    sameAs: [salon.instagram.url],
    potentialAction: {
      '@type': 'ReserveAction',
      target: salon.planityBase,
    },
  };
}

// <photo-maison nom="facade" sizes="100vw" classe="…" prioritaire decoratif> devient une vraie balise <picture>
// avec les versions AVIF + WebP de la photo (le navigateur choisit la plus adaptée).
// <photo-maison nom="signature-textures" … a-venir="Photo de … à venir"> : tant que la photo
// n'a pas été déposée, un cadre « Photo à venir » prend sa place.
function balisePicture(attributs, base) {
  const lire = (nom) => attributs.match(new RegExp(`${nom}="([^"]*)"`))?.[1];
  const nom = lire('nom');
  const classe = lire('classe') ?? '';
  const aVenir = lire('a-venir');
  if (!photoDisponible(nom)) {
    if (aVenir) return photoAVenir(aVenir, classe);
    throw new Error(`Photo introuvable : public/images/${nom}.(jpg|png|webp)`);
  }
  return balisePhoto(nom, {
    base,
    classe,
    sizes: lire('sizes') ?? '100vw',
    prioritaire: /\bprioritaire\b/.test(attributs),
    // « decoratif » : photo d'ambiance déjà décrite ailleurs → texte alternatif vide
    alt: /\bdecoratif\b/.test(attributs) ? '' : undefined,
  });
}

// Petit plugin maison : remplace les %MARQUEURS% de index.html par les vraies valeurs
function donneesDansLeHtml(base) {
  return {
    name: 'donnees-dans-le-html',
    transformIndexHtml(html) {
      const url = `https://emmanuelpannier002.github.io${base}`; // adresse de la démo (à changer pour le domaine définitif)
      return html
        .replace(/<photo-maison([^>]*)><\/photo-maison>/g, (_, attributs) => balisePicture(attributs, base))
        .replaceAll('%PRELOAD_FACADE%', srcset('facade', 'avif', base))
        .replaceAll('%URL%', url)
        .replaceAll('%IMAGE_PARTAGE%', srcSecours('facade', base).slice(base.length))
        .replaceAll('%BASE%', base)
        .replaceAll('%ADRESSE%', adresseComplete())
        .replace('%FICHE_GOOGLE%', JSON.stringify(ficheGoogle(url)));
    },
  };
}

export default defineConfig(({ command }) => {
  // Sur GitHub Pages, le site vit dans le sous-dossier /maison-aura/.
  // En développement (npm run dev), on reste à la racine : http://localhost:5173/
  const base = command === 'build' ? '/maison-aura/' : '/';
  return {
    base,
    plugins: [donneesDansLeHtml(base)],
    server: { port: 5173 },
    // Tests unitaires (npm test) : uniquement les fichiers *.test.js
    test: { include: ['tests/**/*.test.js'] },
    build: {
      rollupOptions: {
        input: {
          accueil: 'index.html',
          mentions: 'mentions-legales.html',
        },
      },
    },
  };
});
