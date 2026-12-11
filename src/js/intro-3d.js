// ==========================================================
// Intro « Pousser la porte » — couche 3D (Three.js).
// Chargée à part (import dynamique), seulement sur les appareils capables.
// Elle redessine les trois photos dans un <canvas> avec :
//  - une parallaxe de profondeur (cartes *-depth.webp) qui suit la souris,
//    l'inclinaison du téléphone, ou un lent mouvement automatique ;
//  - un zoom « en relief » (le premier plan avance plus vite que le fond) ;
//  - un léger flou de profondeur pendant le passage d'une photo à l'autre.
// Le cadrage et le zoom sont calculés comme dans la version simple :
// le passage de l'une à l'autre est donc invisible.
// À la fin de l'intro, tout est détruit pour libérer la carte graphique.
// ==========================================================
import {
  WebGLRenderer,
  Scene,
  OrthographicCamera,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  TextureLoader,
  LinearMipmapLinearFilter,
  Vector2,
  Vector3,
} from 'three';
import { ORIGINES } from './intro-etat.js';
import { IMAGES } from '../data/images.js';

// Force de la parallaxe : mettre 0 pour la désactiver si le rendu déplaît
const PARALLAXE = 1;

const PHOTOS = [
  { cle: 'facade', nom: 'facade' },
  { cle: 'accueil', nom: 'accueil-boutique' },
  { cle: 'salon', nom: 'interieur-miroirs' },
];

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform vec2 uTaille;      // taille du cadre (px)
  uniform vec2 uRegard;      // direction du regard (-1 à 1)
  uniform float uParallaxe;
  uniform sampler2D uImg0, uImg1, uImg2;
  uniform sampler2D uProf0, uProf1, uProf2;
  uniform vec3 uRatios;      // largeur / hauteur de chaque photo
  uniform vec2 uOrig0, uOrig1, uOrig2;
  uniform vec3 uEchelles, uOpacites, uFlous;

  // Équivalent de object-fit: cover cadré à 50 % / 40 % (comme le CSS)
  vec2 couverture(vec2 ecran, float ratioImg) {
    float ratioCadre = uTaille.x / uTaille.y;
    vec2 s = vec2(1.0);
    if (ratioCadre > ratioImg) s.y = ratioImg / ratioCadre;
    else s.x = ratioCadre / ratioImg;
    return (1.0 - s) * vec2(0.5, 0.4) + ecran * s;
  }

  // Les textures ont l'origine en bas : on retourne l'axe vertical
  vec2 tex(vec2 c) { return vec2(c.x, 1.0 - c.y); }

  vec3 photo(sampler2D img, sampler2D prof, float ratio, vec2 origine, float echelle, float flou, vec2 ecran) {
    vec2 c = couverture(ecran, ratio);
    float d = texture2D(prof, tex(c)).r - 0.5;           // -0.5 (loin) à 0.5 (proche)
    float e = echelle * (1.0 + d * 0.16 * (echelle - 1.0)); // le premier plan avance plus vite
    c = origine + (c - origine) / e;
    c += d * uRegard * vec2(-0.022, 0.014) * uParallaxe;
    c = clamp(c, 0.001, 0.999);
    // Flou : on lit une version réduite de la photo (mipmap), lisse et sans dédoublement
    vec3 couleur = texture2D(img, tex(c), flou * 3.0).rgb;
    return couleur;
  }

  void main() {
    vec2 ecran = vec2(vUv.x, 1.0 - vUv.y);
    vec3 couleur = photo(uImg0, uProf0, uRatios.x, uOrig0, uEchelles.x, uFlous.x, ecran);
    if (uOpacites.y > 0.001) couleur = mix(couleur, photo(uImg1, uProf1, uRatios.y, uOrig1, uEchelles.y, uFlous.y, ecran), uOpacites.y);
    if (uOpacites.z > 0.001) couleur = mix(couleur, photo(uImg2, uProf2, uRatios.z, uOrig2, uEchelles.z, uFlous.z, ecran), uOpacites.z);
    gl_FragColor = vec4(couleur, 1.0);
  }
`;

// Où regarde-t-on ? Souris sur ordinateur, inclinaison sur téléphone, sinon mouvement lent
function suivreLeRegard() {
  const cible = new Vector2();
  let source = 'auto';
  const souris = (e) => {
    if (e.pointerType !== 'mouse') return;
    source = 'souris';
    cible.set((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
  };
  const inclinaison = (e) => {
    if (e.gamma == null) return;
    source = 'inclinaison';
    cible.set(Math.max(-1, Math.min(1, e.gamma / 25)), Math.max(-1, Math.min(1, (e.beta - 45) / 25)));
  };
  addEventListener('pointermove', souris, { passive: true });
  // Sur iPhone, l'inclinaison exige une autorisation : on ne la demande pas, mouvement automatique
  const iosDemandeAutorisation = typeof DeviceOrientationEvent?.requestPermission === 'function';
  if (!iosDemandeAutorisation) addEventListener('deviceorientation', inclinaison, { passive: true });

  return {
    lire(t) {
      if (source === 'auto') cible.set(Math.sin(t * 0.35) * 0.7, Math.cos(t * 0.27) * 0.5);
      return cible;
    },
    arreter() {
      removeEventListener('pointermove', souris);
      removeEventListener('deviceorientation', inclinaison);
    },
  };
}

export async function lancerIntro3d(section, sequence) {
  const cadre = section.querySelector('.intro__images');
  const imgs = PHOTOS.map(({ cle }) => section.querySelector(`.intro__plan--${cle} img`));
  const base = import.meta.env.BASE_URL;

  // Les photos déjà affichées par la page servent de textures :
  // même adresse (currentSrc) → le navigateur les reprend de son cache, sans nouveau téléchargement
  await Promise.all(imgs.map((img) => img.decode()));
  const chargeur = new TextureLoader();
  const charger = (url) => chargeur.loadAsync(url);
  const [textures, profondeurs] = await Promise.all([
    Promise.all(imgs.map((img) => charger(img.currentSrc || img.src))),
    Promise.all(PHOTOS.map(({ nom }) => charger(`${base}images/${nom}-depth.webp`))),
  ]);
  textures.forEach((t) => {
    t.generateMipmaps = true; // versions réduites, utilisées pour le flou
    t.minFilter = LinearMipmapLinearFilter;
    t.anisotropy = 4;
  });

  const toile = document.createElement('canvas');
  toile.className = 'intro__toile';
  toile.setAttribute('aria-hidden', 'true');
  cadre.insertBefore(toile, cadre.querySelector('.intro__plan--lignes'));

  let rendu;
  try {
    rendu = new WebGLRenderer({ canvas: toile, antialias: false, powerPreference: 'high-performance' });
  } catch (erreur) {
    // WebGL refusé (désactivé, carte graphique absente…) : on laisse la version simple
    toile.remove();
    [...textures, ...profondeurs].forEach((t) => t.dispose());
    throw erreur;
  }
  rendu.setPixelRatio(Math.min(devicePixelRatio, 1.5));

  const versVec2 = ([x, y]) => new Vector2(x / 100, y / 100);
  const uniforms = {
    uTaille: { value: new Vector2(1, 1) },
    uRegard: { value: new Vector2() },
    uParallaxe: { value: PARALLAXE },
    uImg0: { value: textures[0] },
    uImg1: { value: textures[1] },
    uImg2: { value: textures[2] },
    uProf0: { value: profondeurs[0] },
    uProf1: { value: profondeurs[1] },
    uProf2: { value: profondeurs[2] },
    uRatios: { value: new Vector3(...PHOTOS.map(({ nom }) => IMAGES[nom].largeur / IMAGES[nom].hauteur)) },
    uOrig0: { value: versVec2(ORIGINES.facade) },
    uOrig1: { value: versVec2(ORIGINES.accueil) },
    uOrig2: { value: versVec2(ORIGINES.salon) },
    uEchelles: { value: new Vector3(1, 1, 1) },
    uOpacites: { value: new Vector3(1, 0, 0) },
    uFlous: { value: new Vector3() },
  };
  const geometrie = new PlaneGeometry(2, 2);
  const materiau = new ShaderMaterial({ vertexShader, fragmentShader, uniforms, depthTest: false });
  const scene = new Scene();
  scene.add(new Mesh(geometrie, materiau));
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const redimensionner = () => {
    const { width, height } = cadre.getBoundingClientRect();
    rendu.setSize(width, height, false);
    uniforms.uTaille.value.set(width, height);
  };
  const observateur = new ResizeObserver(redimensionner);
  observateur.observe(cadre);
  redimensionner();

  const regard = suivreLeRegard();
  const lisse = new Vector2();
  let boucle = 0;
  const dessiner = (t) => {
    lisse.lerp(regard.lire(t / 1000), 0.06);
    uniforms.uRegard.value.copy(lisse);
    rendu.render(scene, camera);
    boucle = requestAnimationFrame(dessiner);
  };

  // La séquence (version simple) donne l'avancement : on applique le même état
  const appliquer = (p, e) => {
    const { facade, accueil, salon } = e.images;
    uniforms.uEchelles.value.set(facade.echelle, accueil.echelle, salon.echelle);
    uniforms.uOpacites.value.set(1, accueil.opacite, salon.opacite);
    uniforms.uFlous.value.set(facade.flou, accueil.flou, salon.flou);
  };

  let detruit = false;
  const detruire = () => {
    if (detruit) return;
    detruit = true;
    cancelAnimationFrame(boucle);
    desabonner();
    observateur.disconnect();
    regard.arreter();
    [...textures, ...profondeurs].forEach((t) => t.dispose());
    materiau.dispose();
    geometrie.dispose();
    rendu.dispose();
    rendu.forceContextLoss();
    toile.remove();
    section.classList.remove('intro--3d');
    section.dataset.intro3d = 'termine';
    section.dataset.introMode = 'simple';
  };

  const desabonner = sequence.abonner(appliquer, { quitter: detruire });

  // Premier dessin, puis on masque les photos HTML : la 3D prend le relais
  rendu.render(scene, camera);
  section.classList.add('intro--3d');
  section.dataset.intro3d = 'pret';
  section.dataset.introMode = '3d';
  boucle = requestAnimationFrame(dessiner);

  // Si l'on arrive déjà après l'intro (rechargement en bas de page), inutile de garder la 3D
  if (sequence.avancement() >= 1) detruire();
}
