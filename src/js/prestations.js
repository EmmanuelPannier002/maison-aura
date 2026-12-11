// ==========================================================
// Liste des prestations, en accordéons par famille.
// (Les filtres par famille et par texture arrivent à l'étape 4.)
// ==========================================================

import { prestations, FAMILLES, TEXTURES, TARIF_INCONNU, formatPrix, prixMinimum, lienPlanity } from '../data/prestations.js';
import { echapper } from './contenu.js';

// Familles où certaines combinaisons texture × longueur n'ont pas de prix relevé
const COMBINAISONS_INCOMPLETES = ['coupe', 'soin-bot'];

export function afficherPrestations(cible) {
  if (!cible) return;
  cible.innerHTML = Object.entries(FAMILLES)
    .map(([famille, nomFamille]) => {
      const liste = prestations.filter((p) => p.famille === famille);
      if (liste.length === 0) return '';
      const min = prixMinimum(liste);
      return `<details class="famille" data-famille="${famille}">
        <summary class="famille__entete">
          <span class="famille__nom">${nomFamille}</span>
          <span class="famille__prix">${min != null ? `à partir de ${formatPrix(min)}` : 'Tarif sur Planity'}</span>
        </summary>
        <ul class="famille__liste">
          ${liste.map(ligne).join('')}
        </ul>
        ${COMBINAISONS_INCOMPLETES.includes(famille) ? `<p class="famille__note">Autres longueurs et textures : ${TARIF_INCONNU.toLowerCase()}.</p>` : ''}
      </details>`;
    })
    .join('');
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
