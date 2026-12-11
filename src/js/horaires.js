// ==========================================================
// Horaires d'ouverture, du lundi au dimanche, au format français.
// (« Ouvert maintenant / Fermé » arrive à l'étape 4.)
// ==========================================================

import { salon } from '../data/salon.js';

const JOURS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
const ORDRE = [1, 2, 3, 4, 5, 6, 0]; // la semaine commence le lundi

// « 09:00 » → « 9 h » ; « 10:30 » → « 10 h 30 »
export function formatHeure(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return m ? `${h} h ${String(m).padStart(2, '0')}` : `${h} h`;
}

export function afficherHoraires(cible) {
  if (!cible) return;
  cible.innerHTML = ORDRE.map((jour) => {
    const h = salon.horaires[jour];
    return `<div class="horaires__ligne" data-jour="${jour}">
      <dt>${JOURS[jour]}</dt>
      <dd>${h ? `${formatHeure(h.ouverture)} – ${formatHeure(h.fermeture)}` : 'Fermé'}</dd>
    </div>`;
  }).join('');
}
