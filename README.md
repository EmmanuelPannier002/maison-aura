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

## Vérifier le rendu

```bash
npm run screenshots
```
Prend des captures sur iPhone, petit Android, iPad et deux écrans d'ordinateur, dans le dossier `captures/`.

```bash
npm run test:debordement
```
Vérifie qu'aucune largeur d'écran (de 320 à 1920 px) ne fait apparaître de défilement horizontal.

```bash
npm test
```
Teste le questionnaire « Quel soin pour moi ? » : chaque combinaison de réponses doit donner une prestation existante avec un lien Planity.

```bash
npm run test:navigateur
```
Teste le questionnaire dans un vrai navigateur (souris, clavier, téléphone) et le débordement.

## L'intro « Le Seuil »

- Une arche dorée en 3D (Three.js, `src/js/intro-seuil.js`), chargée seulement après l'affichage de la page, sur les appareils assez puissants.
- Sinon (mouvement réduit, pas de WebGL2, petit appareil, ou image trop saccadée) : une **version fixe**, l'arche et le titre, sans épinglage.
- Ce que l'on voit à chaque instant du défilement est décrit dans un seul fichier : `src/js/intro-etat.js`.
- Pour forcer une version pendant une démo, ajoutez à l'adresse : `?intro=3d` ou `?intro=fixe`. Pour essayer le fond sombre : `?fond=sombre`.
- Les cartes de profondeur (`public/images/*-depth.webp`) sont approximatives. Pour les refaire : `npm run profondeurs`. Pour couper l'effet de relief : `PARALLAXE = 0` dans `src/js/intro-seuil.js`.

## Tester la version finale (sur ordinateur et sur iPhone)

```bash
npm run apercu
```

Cette commande fabrique le site, puis l'affiche exactement comme il sera en ligne :
- sur l'ordinateur : http://localhost:4173/maison-aura/
- sur un téléphone connecté au **même Wi-Fi** : l'adresse « Sur votre téléphone » affichée dans le terminal.

Arrêter : Ctrl + C dans le terminal.

## Qualité mesurée (Lighthouse, version finale)

| | Mobile (4G simulée) | Ordinateur |
|---|---|---|
| Performance | 98 | 90 |
| Accessibilité | 100 | 100 |
| Bonnes pratiques | 100 | 100 |
| Affichage principal (LCP) | 2,3 s | 0,3 s |
| Décalage de mise en page (CLS) | 0 | 0,02 |

Le référencement (SEO) est volontairement bas : la démo est non indexée (`noindex`), à retirer au lancement.

## Remplacer les photos

Les photos du site sont dans le dossier `public/images/`. Pour mettre une meilleure version (ou ajouter une photo de l'équipe), il suffit de déposer le fichier **avec le bon nom** : tout le reste se fait tout seul.

**1. Choisir le bon nom de fichier**

| Où sur le site | Nom du fichier |
|---|---|
| Façade (intro, partage sur les réseaux) | `facade` |
| Accueil / boutique | `accueil-boutique` |
| Miroirs en arche (espace coiffage) | `interieur-miroirs` |
| Bacs à shampoing / Head Spa | `bacs-shampoing` |
| Véranda | `veranda-salon` |
| Carte « Spécialiste bouclés & crépus » | `signature-textures` |
| Carte « Colorimétrie Signature » | `signature-colorimetrie` |
| L'équipe | `equipe-caecilie`, `equipe-nathalie`, `equipe-julie`, `equipe-maela`, `equipe-zelia` |

L'extension peut être `.jpg`, `.jpeg`, `.png`, `.webp` ou `.heic` (photo d'iPhone, convertie automatiquement sur Mac). Exemple : `facade.jpg`, `equipe-julie.png`. Pour l'équipe : le prénom en minuscules, sans accent.

**2. Déposer le fichier** dans `public/images/` (en remplaçant l'ancien s'il porte le même nom ; si l'ancienne version a une autre extension, supprimez-la ou laissez-la : la plus récente est utilisée).

**3. Lancer la commande**

```bash
npm run images
```

Elle lit la vraie taille de chaque photo, fabrique les versions légères (AVIF et WebP, de 480 jusqu'à 2560 px de large, sans jamais agrandir une photo) et range le tout dans `public/images/generees/`. Elle est aussi lancée automatiquement par `npm run dev` et `npm run build`.

**4. Vérifier** : `npm run dev`, puis ouvrez http://localhost:5173/. Le cadre « Photo à venir » a laissé place à la vraie photo, dans la même arche.

À savoir :
- Aucune taille n'est écrite à la main dans le code : une photo plus grande ou d'un autre format ne décale rien.
- Les photos d'équipe sont recadrées en portrait (3 × 4) : préférez des photos où le visage est au centre.
- Les meilleures photos sont les fichiers d'origine (appareil photo ou téléphone), pas des captures d'écran ni des photos « agrandies » par un outil.
- Pour une nouvelle photo avec un autre nom, il faut aussi lui écrire un texte alternatif dans `src/data/images.js`.

## Mettre en ligne (GitHub Pages)

Le site est publié automatiquement à chaque envoi sur GitHub :

```bash
git add -A
git commit -m "Ce que j'ai changé"
git push
```

GitHub vérifie (tests), fabrique le site et le publie en 2 à 3 minutes
(suivi dans l'onglet **Actions** du dépôt). Adresse de la démo :
https://emmanuelpannier002.github.io/maison-aura/

⚠️ Le dépôt est **public** (compte GitHub gratuit) : tout ce qui y est envoyé est visible de tous.
Au lancement officiel : retirer `noindex` (index.html) et `Disallow: /` (public/robots.txt).
