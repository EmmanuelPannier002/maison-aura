# Maison Aura — site démo

Site vitrine de démonstration pour **Maison Aura by Caëcilie** (salon de coiffure à Évrecy).
La réservation se fait sur Planity : le site ne fait qu'informer et orienter.

## Lancer le site sur votre ordinateur

À faire une seule fois (installe les outils dans `node_modules/`) :

```bash
npm install
```

Puis, à chaque fois :

```bash
npm run dev
```

Ouvrez l'adresse affichée dans le terminal (http://localhost:5173/). Chaque modification de fichier s'affiche tout de suite. `Ctrl + C` dans le terminal pour arrêter.

## Modifier les prix, les horaires ou les liens

Tout le texte qui change se trouve dans deux fichiers :

- `src/data/salon.js` : adresse, téléphone, horaires, équipe, liens Planity, avis.
- `src/data/prestations.js` : la liste des prestations et leurs prix.
  - Prix inconnu → `prix: null` (le site affiche « Tarif sur Planity »).
  - Lien direct d'une prestation → remplacer `planityUrl: null` par l'adresse copiée depuis Planity.

## Organisation des dossiers

- `index.html` : la page.
- `public/images/` : les photos (et plus tard `logo.svg`).
- `src/main.js` : point d'entrée du code.
- `src/js/` : un fichier par fonctionnalité (quiz, horaires, intro…).
- `src/styles/` : `variables.css` (couleurs, polices), `base.css`, puis un fichier par section.
- `tests/` : tests automatiques et captures d'écran.

## Déployer

Section à compléter à l'étape 8 (GitHub Pages).
