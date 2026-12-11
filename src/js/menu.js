// ==========================================================
// Menu burger plein écran (téléphone et tablette).
// ==========================================================

export function activerMenu() {
  const entete = document.querySelector('#entete');
  const bouton = entete.querySelector('.burger');
  const libelle = bouton.querySelector('.visuellement-cache');

  const basculer = (ouvrir) => {
    entete.classList.toggle('est-ouvert', ouvrir);
    document.body.classList.toggle('menu-ouvert', ouvrir);
    bouton.setAttribute('aria-expanded', ouvrir);
    libelle.textContent = ouvrir ? 'Fermer le menu' : 'Ouvrir le menu';
  };

  bouton.addEventListener('click', () => basculer(!entete.classList.contains('est-ouvert')));

  // Un lien choisi ferme le menu
  entete.querySelectorAll('.nav a').forEach((a) => a.addEventListener('click', () => basculer(false)));

  // Échap ferme le menu et rend la main au bouton
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && entete.classList.contains('est-ouvert')) {
      basculer(false);
      bouton.focus();
    }
  });

  // Si on agrandit la fenêtre jusqu'à la version ordinateur, on referme
  matchMedia('(min-width: 1024px)').addEventListener('change', (e) => e.matches && basculer(false));
}
