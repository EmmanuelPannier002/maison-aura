// ==========================================================
// Horaires d'ouverture + « Ouvert maintenant / Fermé ».
// L'heure est toujours celle de Paris, même si la visiteuse est à l'étranger.
//
// heureDeParis() et statut() sont des fonctions pures (testées dans tests/horaires.test.js).
// ==========================================================

import { salon } from '../data/salon.js';

const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const ORDRE = [1, 2, 3, 4, 5, 6, 0]; // la semaine commence le lundi
const majuscule = (texte) => texte[0].toUpperCase() + texte.slice(1);

// « 09:00 » → « 9 h » ; « 10:30 » → « 10 h 30 »
export function formatHeure(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return m ? `${h} h ${String(m).padStart(2, '0')}` : `${h} h`;
}

const enMinutes = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

// Jour de la semaine (0 = dimanche) et minutes écoulées depuis minuit, à Paris
const formatParis = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'Europe/Paris',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  hourCycle: 'h23',
});

export function heureDeParis(date = new Date()) {
  const p = Object.fromEntries(formatParis.formatToParts(date).map(({ type, value }) => [type, Number(value)]));
  const jour = new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay();
  return { jour, minutes: p.hour * 60 + p.minute };
}

/**
 * { ouvert: true/false, jour, texte }
 * ex. « Ouvert maintenant · jusqu'à 19 h » ou « Fermé · ouvre lundi à 10 h 30 »
 */
export function statut(date = new Date(), horaires = salon.horaires) {
  const { jour, minutes } = heureDeParis(date);
  const aujourdhui = horaires[jour];

  if (aujourdhui && minutes >= enMinutes(aujourdhui.ouverture) && minutes < enMinutes(aujourdhui.fermeture)) {
    return { ouvert: true, jour, texte: `Ouvert maintenant · jusqu’à ${formatHeure(aujourdhui.fermeture)}` };
  }

  // Fermé : quand rouvre-t-on ?
  if (aujourdhui && minutes < enMinutes(aujourdhui.ouverture)) {
    return { ouvert: false, jour, texte: `Fermé · ouvre aujourd’hui à ${formatHeure(aujourdhui.ouverture)}` };
  }
  for (let i = 1; i <= 7; i++) {
    const suivant = (jour + i) % 7;
    const h = horaires[suivant];
    if (h) {
      const quand = i === 1 ? 'demain' : JOURS[suivant];
      return { ouvert: false, jour, texte: `Fermé · ouvre ${quand} à ${formatHeure(h.ouverture)}` };
    }
  }
  return { ouvert: false, jour, texte: 'Fermé' };
}

// --- Affichage -------------------------------------------------------------

export function afficherHoraires(cible, zoneStatut = document.querySelector('#horaires-statut')) {
  if (!cible) return;

  const mettreAJour = () => {
    const s = statut();
    cible.innerHTML = ORDRE.map((jour) => {
      const h = salon.horaires[jour];
      const estAujourdhui = jour === s.jour;
      return `<div class="horaires__ligne${estAujourdhui ? ' est-aujourdhui' : ''}" data-jour="${jour}">
        <dt>${majuscule(JOURS[jour])}${estAujourdhui ? '<span class="horaires__badge">Aujourd’hui</span>' : ''}</dt>
        <dd>${h ? `${formatHeure(h.ouverture)} – ${formatHeure(h.fermeture)}` : 'Fermé'}</dd>
      </div>`;
    }).join('');

    if (zoneStatut) {
      zoneStatut.textContent = s.texte;
      zoneStatut.classList.toggle('est-ouvert', s.ouvert);
    }
  };

  mettreAJour();
  setInterval(mettreAJour, 60_000); // une fois par minute
}
