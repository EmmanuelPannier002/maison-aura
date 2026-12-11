// ==========================================================
// Point d'entrée du site : Vite part de ce fichier.
// Étape 1 : on charge les polices, les styles et les données,
// et on affiche une page de vérification (remplacée à l'étape 2).
// ==========================================================

// Polices auto-hébergées (aucun appel à Google Fonts)
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/600.css';
import '@fontsource/jost/400.css';
import '@fontsource/jost/500.css';
import '@fontsource/pinyon-script/400.css';

import './styles/variables.css';
import './styles/base.css';
import './styles/verification.css';

import { salon, adresseComplete } from './data/salon.js';
import { prestations, FAMILLES, formatPrix, prixMinimum, parFamille, lienPlanity } from './data/prestations.js';

// Chemin des images (fonctionne en local ET sur GitHub Pages)
const images = `${import.meta.env.BASE_URL}images/`;

const couleurs = ['terracotta', 'creme', 'ivoire', 'rose-poudre', 'or', 'or-clair', 'noir-doux', 'texte'];
const photos = [
  ['facade', 'La façade et son enseigne terracotta'],
  ['accueil-boutique', 'L’accueil et son comptoir cannelé'],
  ['interieur-miroirs', 'Les miroirs en arche dorés'],
  ['bacs-shampoing', 'Les bacs à shampoing et le mot « Recharger »'],
  ['veranda-salon', 'La véranda et ses fauteuils bouclette'],
];

const app = document.querySelector('#app');

app.innerHTML = `
  <header class="verif__entete">
    <span class="wordmark">
      <span class="wordmark__nom">MAISON AURA</span>
      <span class="wordmark__signature">${salon.signature}</span>
    </span>
    <p class="verif__etape">Étape 1 — Initialisation terminée</p>
  </header>

  <section>
    <h1>Le salon qui sublime vos cheveux, pas un genre.</h1>
    <p>${adresseComplete()} · <a href="${salon.telephoneLien}">${salon.telephone}</a></p>
    <a class="bouton" href="${salon.planityBase}" target="_blank" rel="noopener">Réserver</a>
    <a class="bouton bouton--contour" href="#donnees">Voir les données</a>
  </section>

  <section>
    <h2>Palette</h2>
    <ul class="verif__palette">
      ${couleurs.map((c) => `<li><span style="background: var(--${c})"></span>--${c}</li>`).join('')}
    </ul>
  </section>

  <section>
    <h2>Typographies</h2>
    <p class="verif__titre">Cormorant Garamond — Beauté Pure</p>
    <p class="verif__script">by Caëcilie</p>
    <p>Jost — Chaque client·e est accueilli·e selon ses cheveux, jamais selon son genre.</p>
  </section>

  <section>
    <h2>Photos</h2>
    <div class="verif__photos">
      ${photos.map(([f, alt]) => `<figure><img src="${images}${f}.webp" alt="${alt}" loading="lazy" /><figcaption>${f}.webp</figcaption></figure>`).join('')}
    </div>
  </section>

  <section id="donnees">
    <h2>Données</h2>
    <p>${prestations.length} prestations chargées depuis <code>src/data/prestations.js</code>.</p>
    <ul>
      ${Object.entries(FAMILLES)
        .map(([cle, nom]) => {
          const min = prixMinimum(parFamille(cle));
          return `<li>${nom} : ${parFamille(cle).length} prestation(s), ${min != null ? `à partir de ${formatPrix(min)}` : 'tarif sur Planity'}</li>`;
        })
        .join('')}
    </ul>
    <p>Lien de réservation par défaut : <a href="${lienPlanity(prestations[0])}" target="_blank" rel="noopener">${lienPlanity(prestations[0])}</a></p>
    <p>Équipe : ${salon.equipe.map((m) => m.prenom).join(', ')}</p>
  </section>
`;
