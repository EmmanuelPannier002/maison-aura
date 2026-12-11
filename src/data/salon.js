// ==========================================================
// Informations du salon — SOURCE UNIQUE DE VÉRITÉ.
// Pour changer une adresse, un horaire ou un lien : c'est ici.
// ==========================================================

export const salon = {
  nom: 'Maison Aura',
  signature: 'by Caëcilie',

  adresse: {
    rue: '2 Les Cerisiers',
    codePostal: '14210',
    ville: 'Évrecy',
    region: 'Calvados',
  },

  telephone: '02 31 08 23 57',
  telephoneLien: 'tel:+33231082357',

  instagram: {
    compte: '@maisonaurabycaecilie',
    url: 'https://www.instagram.com/maisonaurabycaecilie/',
  },

  // Lien de réservation principal (utilisé quand une prestation n'a pas son propre lien)
  planityBase: 'https://www.planity.com/maison-aura-14210-evrecy',

  // Note et nombre d'avis relevés sur Planity le 8 décembre 2026 (à remettre à jour de temps en temps).
  notePlanity: {
    note: '5,0',
    nombreAvis: 94,
    releveLe: '2026-12-08',
  },

  // Horaires : 0 = dimanche, 1 = lundi … 6 = samedi (convention JavaScript).
  // null = fermé. Heures au format 24 h, heure de Paris.
  horaires: [
    null,                                     // dimanche
    { ouverture: '10:30', fermeture: '18:30' }, // lundi
    { ouverture: '09:00', fermeture: '19:00' }, // mardi
    { ouverture: '09:00', fermeture: '19:00' }, // mercredi
    { ouverture: '09:00', fermeture: '19:00' }, // jeudi
    { ouverture: '09:00', fermeture: '19:00' }, // vendredi
    { ouverture: '08:00', fermeture: '17:30' }, // samedi
  ],

  // Équipe : prénoms uniquement. Bios et photos À COMPLÉTER après le rendez-vous au salon.
  // Photos : déposer public/images/equipe-<prénom sans accent>.jpg (ex. equipe-caecilie.jpg), rien d'autre à changer.
  equipe: [
    { prenom: 'Caëcilie', role: 'Fondatrice', bio: '', photo: null },
    { prenom: 'Nathalie', role: '', bio: '', photo: null },
    { prenom: 'Julie', role: '', bio: '', photo: null },
    { prenom: 'Maëla', role: '', bio: '', photo: null },
    { prenom: 'Zélia', role: '', bio: '', photo: null },
  ],

  // Avis client·es : UNIQUEMENT de vrais avis, recopiés depuis Planity avec l'accord du salon.
  // Tant que la liste est vide, seuls la note et le bouton s'affichent.
  // Format : { prenom: 'Prénom', texte: 'extrait de 200 caractères maximum', date: '2026-12-01' }
  // Les 3 premiers sont affichés.
  avis: [],

  // Professionnelles indépendantes sous le même toit — À CONFIRMER samedi.
  // afficher: false → masqué sur le site.
  sousLeMemeToit: [
    { metier: 'Prothésiste ongulaire', nom: 'À COMPLÉTER', afficher: false },
    { metier: 'Esthéticienne', nom: 'À COMPLÉTER', afficher: false },
  ],

  // Le salon propose déjà des cartes cadeaux via Planity (bouton « Offrir »).
  carteCadeauUrl: 'https://www.planity.com/maison-aura-14210-evrecy',

  // Notre autre salon
  autreSalon: {
    nom: 'Peigne Ciseaux',
    adresse: {
      rue: '1 rue Henri Rosel',
      codePostal: '14320',
      ville: 'Feuguerolles-Bully',
    },
    telephone: '02 31 26 54 59',
    telephoneLien: 'tel:+33231265459',
    planityUrl: 'https://www.planity.com/peigne-ciseaux-14320-feuguerolles-bully-wy2',
  },
};

// Adresse sur une ligne, ex. « 2 Les Cerisiers, 14210 Évrecy »
export function adresseComplete(a = salon.adresse) {
  return `${a.rue}, ${a.codePostal} ${a.ville}`;
}

// Liens d'itinéraire (pas de carte intégrée : plus léger et sans cookies)
export function lienGoogleMaps(a = salon.adresse) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`Maison Aura, ${adresseComplete(a)}`)}`;
}

export function lienApplePlans(a = salon.adresse) {
  return `https://maps.apple.com/?q=${encodeURIComponent(`Maison Aura, ${adresseComplete(a)}`)}`;
}
