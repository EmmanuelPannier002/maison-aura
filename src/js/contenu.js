// ==========================================================
// Remplit la page avec les données de src/data/.
// Dans index.html, les éléments marqués data-lien="…", data-texte="…",
// data-prix="…" reçoivent ici leur vraie valeur.
// ==========================================================

import { salon, adresseComplete, lienGoogleMaps, lienApplePlans } from '../data/salon.js';
import {
  prestations,
  TEXTURES,
  LONGUEURS,
  MENTION_TARIFS,
  formatPrix,
  prixMinimum,
  parFamille,
  lienPlanity,
} from '../data/prestations.js';

// Liens : [href, ouvre un nouvel onglet ?]
const LIENS = {
  planity: [salon.planityBase, true],
  cadeau: [salon.carteCadeauUrl, true],
  tel: [salon.telephoneLien, false],
  instagram: [salon.instagram.url, true],
  'maps-google': [lienGoogleMaps(), true],
  'maps-apple': [lienApplePlans(), true],
  'autre-tel': [salon.autreSalon.telephoneLien, false],
  'autre-planity': [salon.autreSalon.planityUrl, true],
};

const TEXTES = {
  adresse: adresseComplete(),
  telephone: salon.telephone,
  instagram: salon.instagram.compte,
  note: salon.notePlanity.note,
  'mention-tarifs': MENTION_TARIFS,
  'autre-nom': salon.autreSalon.nom,
  'autre-adresse': adresseComplete(salon.autreSalon.adresse).replaceAll('-', '\u2011'), // trait d'union insécable
  'autre-telephone': salon.autreSalon.telephone,
};

const trouver = (id) => prestations.find((p) => p.id === id);

// Petite aide : transforme du texte en HTML sans risque
export function echapper(texte) {
  return String(texte).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

// Applique un lien : nouvel onglet pour les sites extérieurs
export function appliquerLien(a, href, nouvelOnglet = true) {
  a.href = href;
  if (nouvelOnglet) {
    a.target = '_blank';
    a.rel = 'noopener';
  }
}

export function remplirContenus(racine = document) {
  racine.querySelectorAll('[data-lien]').forEach((a) => {
    const lien = LIENS[a.dataset.lien];
    if (lien) appliquerLien(a, ...lien);
  });
  racine.querySelectorAll('[data-texte]').forEach((el) => {
    el.textContent = TEXTES[el.dataset.texte] ?? 'À COMPLÉTER';
  });
  racine.querySelectorAll('[data-prix-min]').forEach((el) => {
    el.textContent = formatPrix(prixMinimum(parFamille(el.dataset.prixMin)));
  });
  racine.querySelectorAll('[data-prix]').forEach((el) => {
    el.textContent = formatPrix(trouver(el.dataset.prix)?.prix);
  });
  racine.querySelectorAll('[data-duree]').forEach((el) => {
    el.textContent = trouver(el.dataset.duree)?.duree ?? '';
  });

  afficherOngletsHeadSpa(racine.querySelector('#headspa-onglets'));
  afficherEquipe(racine.querySelector('#liste-equipe'));
  afficherAvis(racine.querySelector('#liste-avis'));
  afficherVoisines(racine.querySelector('#sous-le-meme-toit'));
}

// --- Tarifs Head Spa en onglets (Lisses / Bouclés / Crépus) ---------------
function afficherOngletsHeadSpa(cible) {
  if (!cible) return;
  const textures = ['lisses', 'boucles', 'crepus'];
  const ONGLETS = { lisses: 'Lisses', boucles: 'Bouclés', crepus: 'Crépus' };
  const supplement = trouver('supplement-soin-bot');

  cible.innerHTML = `
    <div class="onglets" role="tablist" aria-label="Choisir votre texture">
      ${textures
        .map(
          (t, i) => `<button class="onglet" type="button" role="tab" id="onglet-${t}" aria-controls="panneau-${t}"
            aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" title="${TEXTURES[t]}">${ONGLETS[t]}</button>`,
        )
        .join('')}
    </div>
    ${textures
      .map(
        (t, i) => `<div class="panneau" role="tabpanel" id="panneau-${t}" aria-labelledby="onglet-${t}" ${i === 0 ? '' : 'hidden'}>
          <ul class="tarifs">
            ${parFamille('head-spa', t)
              .map(
                (p) => `<li class="tarif">
                  <span class="tarif__nom">${LONGUEURS[p.longueur]}</span>
                  <span class="tarif__duree">${p.duree}</span>
                  <span class="tarif__prix">${formatPrix(p.prix)}</span>
                </li>`,
              )
              .join('')}
          </ul>
        </div>`,
      )
      .join('')}
    <p class="head-spa__supplement">+ ${echapper(supplement.nom)} : ${supplement.duree} · ${formatPrix(supplement.prix)}</p>
    <a class="bouton" href="${lienPlanity(supplement)}" target="_blank" rel="noopener">Réserver un Head Spa</a>
  `;

  // Onglets accessibles : clic, flèches gauche/droite, Début/Fin
  const boutons = [...cible.querySelectorAll('[role="tab"]')];
  const choisir = (bouton) => {
    boutons.forEach((b) => {
      const actif = b === bouton;
      b.setAttribute('aria-selected', actif);
      b.tabIndex = actif ? 0 : -1;
      cible.querySelector(`#${b.getAttribute('aria-controls')}`).hidden = !actif;
    });
  };
  boutons.forEach((b, i) => {
    b.addEventListener('click', () => choisir(b));
    b.addEventListener('keydown', (e) => {
      const n = boutons.length;
      const cibleIndex = { ArrowRight: (i + 1) % n, ArrowLeft: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
      if (cibleIndex === undefined) return;
      e.preventDefault();
      boutons[cibleIndex].focus();
      choisir(boutons[cibleIndex]);
    });
  });
}

// --- Équipe : prénom + photo (placeholder tant qu'il n'y en a pas) ----------
function afficherEquipe(cible) {
  if (!cible) return;
  cible.innerHTML = salon.equipe
    .map(
      (m) => `<li class="membre">
        ${
          m.photo
            ? `<img class="membre__photo" src="${echapper(m.photo)}" alt="${echapper(m.prenom)}" loading="lazy" />`
            : `<div class="photo-a-venir membre__photo" role="img" aria-label="Photo de ${echapper(m.prenom)} à venir"><span>Photo à venir</span></div>`
        }
        <h3 class="membre__prenom">${echapper(m.prenom)}</h3>
        ${m.role ? `<p class="membre__role">${echapper(m.role)}</p>` : ''}
        ${m.bio ? `<p class="membre__bio">${echapper(m.bio)}</p>` : ''}
      </li>`,
    )
    .join('');
}

// --- Avis : n'apparaissent que s'il y a de vrais avis dans salon.js --------
function afficherAvis(cible) {
  if (!cible || salon.avis.length === 0) return;
  cible.innerHTML = salon.avis
    .map((a) => `<li class="avis__carte"><blockquote><p>${echapper(a.texte)}</p></blockquote><p class="avis__auteur">${echapper(a.prenom)}</p></li>`)
    .join('');
  cible.hidden = false;
}

// --- Professionnelles sous le même toit (masquées tant que non confirmées) --
function afficherVoisines(cible) {
  if (!cible) return;
  const visibles = salon.sousLeMemeToit.filter((v) => v.afficher);
  if (visibles.length === 0) return;
  cible.innerHTML = `<li class="infos__voisines-titre">Sous le même toit</li>${visibles
    .map((v) => `<li>${echapper(v.metier)} — ${echapper(v.nom)}</li>`)
    .join('')}`;
  cible.hidden = false;
}
