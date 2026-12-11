// ==========================================================
// Point d'entrée du site : Vite part de ce fichier.
// ==========================================================

// Polices auto-hébergées (aucun appel à Google Fonts)
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/600.css';
import '@fontsource/jost/400.css';
import '@fontsource/jost/500.css';
import '@fontsource/pinyon-script/400.css';

// Styles : variables, base, composants communs, puis un fichier par section
import './styles/variables.css';
import './styles/base.css';
import './styles/composants.css';
import './styles/entete.css';
import './styles/intro.css';
import './styles/manifeste.css';
import './styles/signatures.css';
import './styles/quiz.css';
import './styles/head-spa.css';
import './styles/textures.css';
import './styles/prestations.css';
import './styles/equipe.css';
import './styles/avis-offrir.css';
import './styles/infos.css';
import './styles/pied.css';
import './styles/animations.css';

import { remplirContenus } from './js/contenu.js';
import { activerMenu } from './js/menu.js';
import { afficherPrestations, appliquerFiltre, filtrePourFamille } from './js/prestations.js';
import { afficherHoraires } from './js/horaires.js';
import { activerQuiz } from './js/quiz.js';
import { activerIntro } from './js/intro.js';
import { activerAnimations } from './js/animations.js';

remplirContenus();
afficherPrestations(document.querySelector('#liste-prestations'));
afficherHoraires(document.querySelector('#liste-horaires'));
activerMenu();
activerQuiz(document.querySelector('#quiz-cadre'));
activerIntro(document.querySelector('#accueil'));
// Les animations du reste de la page se préparent quand le navigateur est libre
// (le premier affichage reste ainsi le plus rapide possible)
(window.requestIdleCallback ?? ((f) => setTimeout(f, 200)))(activerAnimations, { timeout: 1500 });

// Liens « Découvrir » et « Voir les tarifs » : ils règlent les filtres avant d'arriver à la carte
document.addEventListener('click', (e) => {
  const lien = e.target.closest('[data-filtre-famille], [data-filtre-texture]');
  if (!lien) return;
  appliquerFiltre({
    famille: lien.dataset.filtreFamille ? filtrePourFamille(lien.dataset.filtreFamille) : 'toutes',
    texture: lien.dataset.filtreTexture ?? 'toutes',
  });
});
