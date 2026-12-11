// ==========================================================
// Prestations & tarifs : filtres (famille + texture) et accordéons par famille.
//
// filtrer() est une fonction pure (testée dans tests/prestations.test.js) ;
// afficherPrestations() s'occupe de la page.
// ==========================================================

import { prestations, FAMILLES, TEXTURES, TARIF_INCONNU, formatPrix, prixMinimum, lienPlanity } from '../data/prestations.js';
import { echapper } from './contenu.js';

// Les pilules de filtre → les familles qu'elles regroupent
export const FILTRES_FAMILLE = {
  toutes: { libelle: 'Toutes', familles: null },
  coiffage: { libelle: 'Coiffage', familles: ['coiffage'] },
  coupe: { libelle: 'Coupe', familles: ['coupe'] },
  'head-spa': { libelle: 'Head Spa', familles: ['head-spa'] },
  soins: { libelle: 'Soins', familles: ['soin-bot', 'consultation'] },
  metamorphose: { libelle: 'Métamorphose', familles: ['metamorphose'] },
  couleur: { libelle: 'Couleur', familles: ['colorimetrie', 'couleur'] },
  evenement: { libelle: 'Événement', familles: ['evenement'] },
  barbe: { libelle: 'Barbe', familles: ['barbe'] },
};

// Le sélecteur de texture
export const FILTRES_TEXTURE = {
  toutes: 'Toutes textures',
  lisses: TEXTURES.lisses,
  boucles: TEXTURES.boucles,
  crepus: TEXTURES.crepus,
};

// Pour les liens « Découvrir » qui visent une famille précise (ex. colorimetrie → pilule Couleur)
export function filtrePourFamille(famille) {
  return Object.keys(FILTRES_FAMILLE).find((cle) => FILTRES_FAMILLE[cle].familles?.includes(famille)) ?? 'toutes';
}

/**
 * Filtre la liste. Une prestation « toutes textures » reste visible quel que soit le filtre texture.
 * Renvoie un tableau de { famille, nom, prestations: [...] } (familles vides retirées).
 */
export function filtrer({ famille = 'toutes', texture = 'toutes' } = {}, liste = prestations) {
  const familles = FILTRES_FAMILLE[famille]?.familles ?? null;
  return Object.entries(FAMILLES)
    .filter(([cle]) => !familles || familles.includes(cle))
    .map(([cle, nom]) => ({
      famille: cle,
      nom,
      prestations: liste.filter(
        (p) => p.famille === cle && (texture === 'toutes' || p.texture === texture || p.texture === 'toutes'),
      ),
    }))
    .filter((groupe) => groupe.prestations.length > 0);
}

// --- Affichage -------------------------------------------------------------

const etat = { famille: 'toutes', texture: 'toutes' };
let cible = null;

export function afficherPrestations(element) {
  cible = element;
  if (!cible) return;

  cible.innerHTML = `
    <div class="filtres">
      <fieldset class="filtres__groupe">
        <legend class="visuellement-cache">Type de prestation</legend>
        <div class="pilules">
          ${Object.entries(FILTRES_FAMILLE)
            .map(
              ([cle, f]) => `<label class="pilule">
                <input type="radio" name="filtre-famille" value="${cle}" ${cle === etat.famille ? 'checked' : ''} />
                <span>${f.libelle}</span>
              </label>`,
            )
            .join('')}
        </div>
      </fieldset>
      <fieldset class="filtres__groupe filtres__groupe--texture">
        <legend>Votre texture</legend>
        <div class="segments">
          ${Object.entries(FILTRES_TEXTURE)
            .map(
              ([cle, libelle]) => `<label class="segment">
                <input type="radio" name="filtre-texture" value="${cle}" ${cle === etat.texture ? 'checked' : ''} />
                <span>${libelle}</span>
              </label>`,
            )
            .join('')}
        </div>
      </fieldset>
    </div>
    <p class="filtres__compte" id="prestations-compte" aria-live="polite"></p>
    <div class="familles" id="prestations-familles"></div>
  `;

  cible.addEventListener('change', (e) => {
    if (e.target.name === 'filtre-famille') etat.famille = e.target.value;
    if (e.target.name === 'filtre-texture') etat.texture = e.target.value;
    rafraichir();
  });

  rafraichir();
}

// Appelée par les liens « Découvrir » / « Voir les tarifs » des autres sections
export function appliquerFiltre({ famille, texture }) {
  if (famille) etat.famille = famille;
  if (texture) etat.texture = texture;
  if (!cible) return;
  cible.querySelectorAll('input[type="radio"]').forEach((input) => {
    input.checked = input.value === (input.name === 'filtre-famille' ? etat.famille : etat.texture);
  });
  rafraichir();
}

function rafraichir() {
  const groupes = filtrer(etat);
  const zone = cible.querySelector('#prestations-familles');
  // Un seul type choisi → on ouvre directement l'accordéon
  const ouvrir = etat.famille !== 'toutes' || groupes.length === 1;

  zone.innerHTML = groupes.length
    ? groupes.map((g) => htmlFamille(g, ouvrir)).join('')
    : `<p class="familles__vide">${TARIF_INCONNU}.</p>`;

  const total = groupes.reduce((n, g) => n + g.prestations.length, 0);
  cible.querySelector('#prestations-compte').textContent =
    `${total} prestation${total > 1 ? 's' : ''} affichée${total > 1 ? 's' : ''}` +
    (etat.texture !== 'toutes' ? ` pour cheveux ${FILTRES_TEXTURE[etat.texture].toLowerCase()}` : '');
}

// Familles où certaines combinaisons texture × longueur n'ont pas de prix relevé
const COMBINAISONS_INCOMPLETES = ['coupe', 'soin-bot'];

function htmlFamille(g, ouvert) {
  const min = prixMinimum(g.prestations);
  return `<details class="famille" data-famille="${g.famille}" ${ouvert ? 'open' : ''}>
    <summary class="famille__entete">
      <span class="famille__nom">${g.nom}</span>
      <span class="famille__prix">${min != null ? `à partir de ${formatPrix(min)}` : 'Tarif sur Planity'}</span>
    </summary>
    <ul class="famille__liste">
      ${g.prestations.map(ligne).join('')}
    </ul>
    ${COMBINAISONS_INCOMPLETES.includes(g.famille) ? `<p class="famille__note">Autres longueurs et textures : ${TARIF_INCONNU.toLowerCase()}.</p>` : ''}
  </details>`;
}

function ligne(p) {
  return `<li class="presta" data-texture="${p.texture}">
    <div class="presta__infos">
      <span class="presta__nom">${echapper(p.nom)}</span>
      <span class="presta__details">${[p.duree, p.texture !== 'toutes' ? TEXTURES[p.texture] : null].filter(Boolean).join(' · ')}</span>
    </div>
    <span class="presta__prix">${formatPrix(p.prix)}</span>
    <a class="presta__reserver" href="${lienPlanity(p)}" target="_blank" rel="noopener">Réserver<span class="visuellement-cache"> : ${echapper(p.nom)}</span></a>
  </li>`;
}
