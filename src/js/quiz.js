// ==========================================================
// Questionnaire « Quel soin pour moi ? »
//
// 1. recommander(texture, longueur, envie) : la logique, une « fonction pure »
//    (mêmes réponses → même résultat, sans toucher à la page). Testée dans tests/quiz.test.js.
// 2. activerQuiz(cadre) : l'affichage, une question par écran.
//
// Tout vient de src/data/prestations.js : changer un prix là-bas le change ici.
// ==========================================================

import { prestations, TEXTURES, LONGUEURS, formatPrix, lienPlanity } from '../data/prestations.js';
import { echapper } from './contenu.js';

// --- Les questions ---------------------------------------------------------

export const QUESTIONS = [
  {
    cle: 'texture',
    titre: 'Votre texture ?',
    choix: [
      { valeur: 'lisses', libelle: TEXTURES.lisses },
      { valeur: 'boucles', libelle: TEXTURES.boucles },
      { valeur: 'crepus', libelle: TEXTURES.crepus },
      { valeur: 'inconnue', libelle: 'Je ne sais pas' },
    ],
  },
  {
    cle: 'longueur',
    titre: 'Votre longueur ?',
    choix: Object.entries(LONGUEURS).map(([valeur, libelle]) => ({ valeur, libelle })),
  },
  {
    cle: 'envie',
    titre: 'Votre envie ?',
    choix: [
      { valeur: 'coiffer', libelle: 'Me coiffer' },
      { valeur: 'detente', libelle: 'Prendre soin & me détendre', detail: 'Head Spa' },
      { valeur: 'reparer', libelle: 'Réparer mes cheveux', detail: 'Soin bot' },
      { valeur: 'transformer', libelle: 'Me transformer', detail: 'Métamorphose' },
      { valeur: 'couleurs', libelle: 'Trouver mes couleurs', detail: 'Colorimétrie' },
      { valeur: 'evenement', libelle: 'Un événement' },
    ],
  },
];

// --- La logique ------------------------------------------------------------

const parId = (id) => prestations.find((p) => p.id === id);

// Trouve LA prestation d'une famille pour une texture (et une longueur si donnée)
function chercher(famille, texture, longueur = undefined) {
  return prestations.find(
    (p) => p.famille === famille && p.texture === texture && (longueur === undefined || p.longueur === longueur),
  );
}

/**
 * Renvoie la recommandation :
 * { principale, complement, alternatives: [1 ou 2 prestations], message }
 * - principale : la prestation à réserver
 * - complement : un supplément à ajouter (ou null)
 * - message : une phrase d'explication (ou null)
 */
export function recommander(texture, longueur, envie) {
  const consultation = parId('consultation-sur-place');
  const visio = parId('consultation-visio');

  // « Je ne sais pas » → la consultation, sur place ou en visio
  if (texture === 'inconnue' || !texture) {
    return {
      principale: consultation,
      complement: null,
      alternatives: [visio],
      message: 'Pas de souci : une consultation de 30 minutes permet de faire le point sur vos cheveux et de choisir ensemble le bon soin.',
    };
  }

  const coiffage = chercher('coiffage', texture, longueur);
  const headSpa = chercher('head-spa', texture, longueur);
  const supplement = parId('supplement-soin-bot');

  switch (envie) {
    case 'coiffer': {
      const coupe = chercher('coupe', texture, longueur);
      return { principale: coiffage, complement: null, alternatives: [coupe ?? headSpa, coupe ? headSpa : null].filter(Boolean), message: null };
    }

    case 'detente':
      return { principale: headSpa, complement: supplement, alternatives: [coiffage], message: null };

    case 'reparer': {
      // Soins bot listés pour cette texture et cette longueur (ex. brushing, ou coupe + brushing)
      const soins = prestations.filter((p) => p.famille === 'soin-bot' && !p.supplement && p.texture === texture && p.longueur === longueur);
      if (soins.length > 0) {
        return { principale: soins[0], complement: null, alternatives: [...soins.slice(1), headSpa].slice(0, 2), message: null };
      }
      // Pas de Soin bot seul listé pour ces cheveux : Head Spa + supplément réparateur
      return {
        principale: headSpa,
        complement: supplement,
        alternatives: [consultation],
        message: 'Pour vos cheveux, le soin réparateur se fait en complément d’un Head Spa : ajoutez le supplément Soin bot lors de la réservation.',
      };
    }

    case 'transformer':
      return { principale: chercher('metamorphose', texture), complement: null, alternatives: [parId('colorimetrie-signature'), consultation], message: null };

    case 'couleurs':
      return { principale: parId('colorimetrie-signature'), complement: null, alternatives: [parId('couleur-gloss'), consultation], message: null };

    case 'evenement':
      return { principale: parId('evenement-tous-types'), complement: null, alternatives: [parId('evenement-mariage')], message: null };

    default:
      return { principale: consultation, complement: null, alternatives: [visio], message: null };
  }
}

// --- L'affichage -----------------------------------------------------------

export function activerQuiz(cadre) {
  if (!cadre) return;
  const reponses = {};
  let etape = 0; // 0, 1, 2 = questions ; 3 = résultat

  function afficher() {
    const resultat = etape >= QUESTIONS.length || reponses.texture === 'inconnue';
    cadre.innerHTML = resultat ? htmlResultat() : htmlQuestion(QUESTIONS[etape]);

    // Le focus va sur le nouveau titre : clavier et lecteur d'écran suivent
    cadre.querySelector('[data-focus]')?.focus({ preventScroll: true });
    // Si le haut du questionnaire est caché (sous l'en-tête), on le remonte en vue
    const hauteurEntete = document.querySelector('#entete')?.offsetHeight ?? 0;
    if (cadre.getBoundingClientRect().top < hauteurEntete) cadre.scrollIntoView({ block: 'start' });
  }

  function htmlQuestion(q) {
    const progression = Math.round((etape / QUESTIONS.length) * 100);
    return `
      <div class="quiz__progression" role="progressbar" aria-label="Progression" aria-valuemin="0" aria-valuemax="${QUESTIONS.length}" aria-valuenow="${etape}">
        <span style="width: ${progression}%"></span>
      </div>
      <p class="quiz__compteur">Question ${etape + 1} sur ${QUESTIONS.length}</p>
      <fieldset class="quiz__question">
        <legend><h3 tabindex="-1" data-focus>${q.titre}</h3></legend>
        <div class="quiz__choix">
          ${q.choix
            .map(
              (c) => `<button class="quiz__carte${reponses[q.cle] === c.valeur ? ' est-choisi' : ''}" type="button" data-valeur="${c.valeur}">
                <span class="quiz__carte-libelle">${echapper(c.libelle)}</span>
                ${c.detail ? `<span class="quiz__carte-detail">${echapper(c.detail)}</span>` : ''}
              </button>`,
            )
            .join('')}
        </div>
      </fieldset>
      ${etape > 0 ? '<button class="quiz__retour" type="button" data-action="retour">← Question précédente</button>' : ''}
    `;
  }

  function carte(p, classe) {
    return `<div class="${classe}">
      <p class="${classe}__nom">${echapper(p.nom)}</p>
      <p class="${classe}__infos">${[p.duree, formatPrix(p.prix)].filter(Boolean).join(' · ')}</p>
    </div>`;
  }

  function htmlResultat() {
    const r = recommander(reponses.texture, reponses.longueur, reponses.envie);
    const p = r.principale;
    // Annonce du résultat pour les lecteurs d'écran
    const annonce = document.querySelector('#quiz-annonce');
    if (annonce) annonce.textContent = `Notre conseil : ${p.nom}, ${[p.duree, formatPrix(p.prix)].filter(Boolean).join(', ')}.`;
    return `
      <div class="quiz__progression" aria-hidden="true"><span style="width: 100%"></span></div>
      <div class="quiz__resultat">
        <p class="surtitre">Notre conseil</p>
        <h3 tabindex="-1" data-focus>${echapper(p.nom)}</h3>
        <p class="quiz__resultat-infos">${[p.duree, formatPrix(p.prix)].filter(Boolean).join(' · ')}</p>
        ${r.message ? `<p class="quiz__message">${echapper(r.message)}</p>` : ''}
        ${r.complement ? `<p class="quiz__complement">En option : ${echapper(r.complement.nom)} — ${r.complement.duree} · ${formatPrix(r.complement.prix)}</p>` : ''}
        <a class="bouton" href="${lienPlanity(p)}" target="_blank" rel="noopener">Réserver ce soin</a>
        <p class="quiz__consigne">Sur Planity, sélectionnez : <strong>${echapper(p.nom)}</strong></p>

        ${
          r.alternatives.length
            ? `<div class="quiz__alternatives">
                <p class="quiz__alternatives-titre">Vous pourriez aussi aimer</p>
                ${r.alternatives.map((a) => carte(a, 'alternative')).join('')}
              </div>`
            : ''
        }
      </div>
      <div class="quiz__actions-fin">
        <button class="quiz__retour" type="button" data-action="retour">← Modifier ma réponse</button>
        <button class="quiz__retour" type="button" data-action="recommencer">Recommencer</button>
      </div>
    `;
  }

  // Un seul écouteur pour tous les boutons du questionnaire
  cadre.addEventListener('click', (e) => {
    const bouton = e.target.closest('button');
    if (!bouton) return;

    if (bouton.dataset.valeur) {
      reponses[QUESTIONS[etape].cle] = bouton.dataset.valeur;
      etape = reponses.texture === 'inconnue' ? QUESTIONS.length : etape + 1;
    } else if (bouton.dataset.action === 'retour') {
      etape = reponses.texture === 'inconnue' ? 0 : Math.max(0, Math.min(etape, QUESTIONS.length) - 1);
    } else if (bouton.dataset.action === 'recommencer') {
      Object.keys(reponses).forEach((k) => delete reponses[k]);
      etape = 0;
    }
    afficher();
  });

  // Première question sans voler le focus au chargement de la page
  cadre.innerHTML = htmlQuestion(QUESTIONS[0]);
}
