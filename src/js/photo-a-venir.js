// ==========================================================
// Cadre « Photo à venir » : utilisé tant qu'une vraie photo n'est pas fournie
// (équipe, signatures). Partagé entre le navigateur (contenu.js) et le build
// (vite.config.js) : pas de code propre au navigateur ici.
// ==========================================================

// Brin de pampa et petite fleur séchée, en traits dorés
export const MOTIF_PAMPA = `<svg class="photo-a-venir__motif" viewBox="0 0 80 120" aria-hidden="true" focusable="false">
  <path d="M42 118 C 42 92, 44 64, 48 34" />
  <path d="M47 40 c -7 -6, -13 -13, -15 -23" />
  <path d="M47 40 c 6 -8, 9 -16, 9 -26" />
  <path d="M48 34 c -1 -8, 0 -16, 3 -24" />
  <path d="M46 52 c -9 -4, -16 -10, -20 -20" />
  <path d="M46 52 c 8 -5, 14 -12, 17 -21" />
  <path d="M45 65 c -8 -2, -13 -7, -17 -14" />
  <path d="M45 65 c 7 -3, 12 -8, 15 -15" />
  <path d="M38 118 C 36 102, 31 90, 24 80" />
  <circle cx="22" cy="76" r="4" />
  <path d="M22 72 v -4 M26 76 h 4 M18 76 h -4 M22 80 v 3" />
  <path d="M31 96 c -5 -1, -9 -4, -10 -9" />
</svg>`;

const echapper = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/**
 * @param {string} description lue par les lecteurs d'écran, ex. « Photo de Julie à venir »
 * @param {string} [classe] classe supplémentaire (ex. membre__photo)
 */
export function photoAVenir(description, classe = '') {
  return `<div class="photo-a-venir${classe ? ` ${classe}` : ''}" role="img" aria-label="${echapper(description)}">${MOTIF_PAMPA}<p class="photo-a-venir__texte" aria-hidden="true">Photo à venir</p></div>`;
}
