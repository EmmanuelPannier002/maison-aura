// ==========================================================
// Intro « Le Seuil » : la scène 3D (Three.js), chargée à part.
//  - Une arche dorée en relief (métal qui reflète une pièce virtuelle),
//    calée exactement sur l'arche de la page (.intro__arche) : le relais est invisible.
//  - Dans l'arche : la photo (façade → accueil → salon), avec un léger relief
//    qui suit la souris ou l'inclinaison, et des fondus « dorés ».
//  - Autour : des rubans dorés qui ondulent et des brins de pampa qui dérivent.
//  - Au défilement : on recule un peu, on plonge vers l'arche, on la franchit ;
//    les rubans se rejoignent en un seul fil qui descend au centre de l'écran :
//    le fil doré du site part de là.
// Économe : rendu en pause hors de l'écran, tout est libéré une fois l'intro passée,
// qualité réduite (puis retour à la version fixe) si l'appareil peine.
// ==========================================================
import {
  WebGLRenderer,
  Scene,
  PerspectiveCamera,
  Mesh,
  Group,
  Curve,
  CatmullRomCurve3,
  TubeGeometry,
  PlaneGeometry,
  BufferAttribute,
  MeshStandardMaterial,
  MeshBasicMaterial,
  ShaderMaterial,
  InstancedMesh,
  Object3D,
  CanvasTexture,
  TextureLoader,
  PMREMGenerator,
  Vector2,
  Vector3,
  Color,
  NeutralToneMapping,
  LinearMipmapLinearFilter,
  DoubleSide,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { etatSeuil, CADRAGES } from './intro-etat.js';
import { IMAGES } from '../data/images.js';

const FOV = 30;
const Z0 = 10; // distance de la caméra à l'arche au départ
const TAN = Math.tan(((FOV / 2) * Math.PI) / 180);
const OR = new Color('#d6ad62');
const PHOTOS = ['facade', 'accueil-boutique', 'interieur-miroirs'];
const PARALLAXE = 1; // relief de la photo : mettre 0 pour le désactiver

const borner = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const melange = (a, b, t) => a + (b - a) * t;

// ---------- L'arche : deux montants et un demi-cercle, parcourus à vitesse constante ----------
class CourbeArche extends Curve {
  constructor(largeur, hauteur) {
    super();
    this.r = largeur / 2;
    this.droit = hauteur - this.r; // hauteur des montants
    this.longueur = 2 * this.droit + Math.PI * this.r;
  }
  getPoint(t, cible = new Vector3()) {
    const d = t * this.longueur;
    const { r, droit } = this;
    if (d <= droit) return cible.set(-r, d, 0); // montant gauche, en montant
    if (d <= droit + Math.PI * r) {
      const a = Math.PI - (d - droit) / r; // de gauche à droite par le haut
      return cible.set(Math.cos(a) * r, droit + Math.sin(a) * r, 0);
    }
    return cible.set(r, droit - (d - droit - Math.PI * r), 0); // montant droit, en descendant
  }
}

// ---------- La photo dans l'arche ----------
const vertexPhoto = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const fragmentPhoto = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uImg0, uImg1, uImg2, uProf0, uProf1, uProf2;
  uniform vec3 uRatios, uZooms;
  uniform vec2 uCentre0, uCentre1, uCentre2;
  uniform float uAspect;   // largeur / hauteur du cadre
  uniform float uPhoto;    // 0 façade, 1 accueil, 2 salon
  uniform float uOpacite;
  uniform vec2 uRegard;
  uniform vec3 uOr;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float bruit(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }

  // Cadrage « cover » + zoom + point central, et relief (carte de profondeur)
  vec3 photo(sampler2D img, sampler2D prof, float ratio, float zoom, vec2 centre, vec2 q) {
    vec2 visible = vec2(uAspect / ratio, 1.0) / zoom;
    vec2 c = centre + (q - 0.5) * visible;
    float d = texture2D(prof, vec2(c.x, 1.0 - c.y)).r - 0.5;
    c += d * uRegard * vec2(-0.018, 0.012) * ${PARALLAXE.toFixed(1)};
    c = clamp(c, 0.001, 0.999);
    return texture2D(img, vec2(c.x, 1.0 - c.y)).rgb;
  }

  void main() {
    // Forme de l'arche : rectangle surmonté d'un demi-cercle (bord adouci, sans crénelage)
    float rayonH = 0.5 * uAspect;
    vec2 m = vec2(vUv.x - 0.5, max(0.0, vUv.y - (1.0 - rayonH)) / uAspect);
    float dist = length(m);
    float bord = fwidth(dist) * 1.5;
    float dedans = 1.0 - smoothstep(0.5 - bord, 0.5, dist);
    if (dedans <= 0.0) discard;

    vec2 q = vec2(vUv.x, 1.0 - vUv.y);
    vec3 c0 = photo(uImg0, uProf0, uRatios.x, uZooms.x, uCentre0, q);
    vec3 c1 = photo(uImg1, uProf1, uRatios.y, uZooms.y, uCentre1, q);
    vec3 c2 = photo(uImg2, uProf2, uRatios.z, uZooms.z, uCentre2, q);
    vec3 a = uPhoto < 1.0 ? c0 : c1;
    vec3 b = uPhoto < 1.0 ? c1 : c2;
    float t = uPhoto < 1.0 ? uPhoto : uPhoto - 1.0;

    // Fondu « dissous » avec un liseré doré qui court sur la frontière
    float n = bruit(q * vec2(7.0 * uAspect, 7.0)) * 0.6 + bruit(q * vec2(19.0 * uAspect, 19.0)) * 0.4;
    float seuil = t * 1.2 - 0.1;
    float revele = 1.0 - smoothstep(seuil - 0.035, seuil, n);
    float liseré = smoothstep(seuil - 0.06, seuil - 0.025, n) * (1.0 - smoothstep(seuil - 0.025, seuil + 0.005, n));
    liseré *= step(0.001, t) * step(t, 0.999);
    vec3 couleur = mix(a, b, revele) + uOr * liseré * 0.75;

    // Légère lumière dorée en haut de l'arche
    couleur += uOr * 0.08 * smoothstep(0.55, 1.0, vUv.y);
    gl_FragColor = vec4(couleur, dedans * uOpacite);
  }
`.replace(/liseré/g, 'lisere');

// ---------- Rubans : ondulent, puis se rejoignent en un seul fil ----------
function materiauRuban(uniformesCommuns, phase, decalage) {
  const materiau = new MeshStandardMaterial({ color: OR, metalness: 1, roughness: 0.32, envMapIntensity: 1.25 });
  materiau.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniformesCommuns, { uPhase: { value: phase }, uDecalage: { value: decalage } });
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute vec3 aCentre;
        attribute vec3 aCible;
        uniform float uTemps, uConvergence, uRayonCible, uPhase, uDecalage;`,
      )
      .replace(
        '#include <begin_vertex>',
        `vec3 transformed = position;
        vec3 ondule = vec3(sin(position.z * 0.7 + uTemps * 0.45 + uPhase) * 0.07, cos(position.z * 0.55 + uTemps * 0.35 + uPhase * 1.7) * 0.06, 0.0);
        float conv = clamp(uConvergence * 1.25 - uDecalage, 0.0, 1.0);
        conv = conv * conv * (3.0 - 2.0 * conv);
        vec3 cible = aCible + (position - aCentre) * uRayonCible;
        transformed = mix(position + ondule * (1.0 - conv), cible, conv);`,
      );
  };
  return materiau;
}

// Tube le long d'une courbe, avec pour chaque sommet : le point de la courbe (aCentre)
// et le point correspondant du fil final (aCible)
function tubeRuban(courbe, cibleA, segments, rayon) {
  const geometrie = new TubeGeometry(courbe, segments, rayon, 6, false);
  const n = geometrie.attributes.position.count;
  const centres = new Float32Array(n * 3);
  const cibles = new Float32Array(n * 3);
  const radial = 7; // 6 côtés + 1
  const p = new Vector3();
  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    courbe.getPointAt(u, p);
    const c = cibleA(u);
    for (let j = 0; j < radial; j++) {
      const k = (i * radial + j) * 3;
      centres.set([p.x, p.y, p.z], k);
      cibles.set([c.x, c.y, c.z], k);
    }
  }
  geometrie.setAttribute('aCentre', new BufferAttribute(centres, 3));
  geometrie.setAttribute('aCible', new BufferAttribute(cibles, 3));
  return geometrie;
}

// ---------- Brins de pampa (dessinés une fois dans un petit canevas) ----------
function texturePampa() {
  const toile = document.createElement('canvas');
  toile.width = 128;
  toile.height = 256;
  const g = toile.getContext('2d');
  g.lineCap = 'round';
  const tige = (t) => [64 + Math.sin(t * 2.4) * 10 * t, 250 - t * 232];
  g.strokeStyle = 'rgba(236, 210, 150, 0.9)';
  g.lineWidth = 1.6;
  g.beginPath();
  for (let t = 0; t <= 1; t += 0.02) g.lineTo(...tige(t));
  g.stroke();
  let graine = 7;
  const hasard = () => ((graine = (graine * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 140; i++) {
    const t = 0.28 + hasard() * 0.72;
    const [x, y] = tige(t);
    const cote = hasard() < 0.5 ? -1 : 1;
    const longueur = (10 + hasard() * 26) * (1 - Math.abs(t - 0.72) * 0.9);
    const angle = -Math.PI / 2 + cote * (0.35 + hasard() * 0.7);
    g.strokeStyle = `rgba(240, 218, 165, ${0.25 + hasard() * 0.5})`;
    g.lineWidth = 0.7 + hasard() * 0.9;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(angle) * longueur * 0.5, y + Math.sin(angle) * longueur * 0.3, x + Math.cos(angle) * longueur, y + Math.sin(angle) * longueur);
    g.stroke();
  }
  return new CanvasTexture(toile);
}

// ---------- Où regarde-t-on ? Souris, inclinaison du téléphone, sinon mouvement lent ----------
function suivreLeRegard() {
  const cible = new Vector2();
  const lisse = new Vector2();
  let source = 'auto';
  const souris = (e) => {
    if (e.pointerType !== 'mouse') return;
    source = 'souris';
    cible.set((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
  };
  const inclinaison = (e) => {
    if (e.gamma == null) return;
    source = 'inclinaison';
    cible.set(borner(e.gamma / 25, -1, 1), borner((e.beta - 45) / 25, -1, 1));
  };
  addEventListener('pointermove', souris, { passive: true });
  // Sur iPhone, l'inclinaison exige une autorisation : on ne la demande pas (mouvement lent)
  if (typeof DeviceOrientationEvent?.requestPermission !== 'function') addEventListener('deviceorientation', inclinaison, { passive: true });
  return {
    lire(t) {
      if (source === 'auto') cible.set(Math.sin(t * 0.35) * 0.6, Math.cos(t * 0.27) * 0.4);
      return lisse.lerp(cible, 0.06);
    },
    arreter() {
      removeEventListener('pointermove', souris);
      removeEventListener('deviceorientation', inclinaison);
    },
  };
}

// Images par seconde sur une durée donnée (mesurées sur le vrai rendu)
function compteur() {
  let images = 0;
  let debut = 0;
  return {
    tic(t) {
      if (!debut) debut = t;
      images++;
      return t - debut >= 1200 ? (images * 1000) / (t - debut) : null;
    },
    remettre() {
      images = 0;
      debut = 0;
    },
  };
}

// ==========================================================
// Construction de la scène
// ==========================================================
async function construire(section, { repli, force }) {
  const scene3d = section.querySelector('.intro__scene');
  const arche = section.querySelector('.intro__arche');
  const titre = section.querySelector('.intro__contenu');
  const bienvenue = section.querySelector('.intro__bienvenue');
  const defiler = section.querySelector('.intro__defiler');
  const base = import.meta.env.BASE_URL;
  const mobile = matchMedia('(pointer: coarse)').matches;

  // --- Rendu
  const toile = document.createElement('canvas');
  toile.className = 'intro__toile';
  toile.setAttribute('aria-hidden', 'true');
  let rendu;
  try {
    rendu = new WebGLRenderer({ canvas: toile, alpha: true, antialias: devicePixelRatio < 2, powerPreference: 'high-performance' });
  } catch (erreur) {
    toile.remove();
    throw erreur;
  }
  scene3d.prepend(toile);
  rendu.setClearColor(0x000000, 0);
  rendu.toneMapping = NeutralToneMapping;
  let ratioPixels = Math.min(devicePixelRatio, mobile ? 1.5 : 2);
  rendu.setPixelRatio(ratioPixels);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(rendu);
  const environnement = new RoomEnvironment();
  scene.environment = pmrem.fromScene(environnement, 0.04).texture;
  environnement.dispose?.();
  const camera = new PerspectiveCamera(FOV, 1, 0.05, 60);

  // --- Photos : la façade déjà affichée par la page (cache), les deux autres à la bonne taille
  const chargeur = new TextureLoader();
  const hauteurArchePx = arche.getBoundingClientRect().height;
  const urlPhoto = (nom) => {
    if (nom === 'facade') {
      const img = arche.querySelector('img');
      return img.currentSrc || img.src;
    }
    const besoin = hauteurArchePx * ratioPixels * CADRAGES[nom].zoom * (IMAGES[nom].largeur / IMAGES[nom].hauteur);
    const largeur = IMAGES[nom].largeurs.find((l) => l >= besoin) ?? IMAGES[nom].largeur;
    return `${base}images/generees/${nom}-${largeur}.webp`;
  };
  const [textures, profondeurs] = await Promise.all([
    Promise.all(PHOTOS.map((nom) => chargeur.loadAsync(urlPhoto(nom)))),
    Promise.all(PHOTOS.map((nom) => chargeur.loadAsync(`${base}images/${nom}-depth.webp`))),
  ]);
  for (const t of textures) t.minFilter = LinearMipmapLinearFilter;

  const uniformesPhoto = {
    uImg0: { value: textures[0] },
    uImg1: { value: textures[1] },
    uImg2: { value: textures[2] },
    uProf0: { value: profondeurs[0] },
    uProf1: { value: profondeurs[1] },
    uProf2: { value: profondeurs[2] },
    uRatios: { value: new Vector3(...PHOTOS.map((n) => IMAGES[n].largeur / IMAGES[n].hauteur)) },
    uZooms: { value: new Vector3(...PHOTOS.map((n) => CADRAGES[n].zoom)) },
    uCentre0: { value: new Vector2(...CADRAGES[PHOTOS[0]].centre) },
    uCentre1: { value: new Vector2(...CADRAGES[PHOTOS[1]].centre) },
    uCentre2: { value: new Vector2(...CADRAGES[PHOTOS[2]].centre) },
    uAspect: { value: 0.64 },
    uPhoto: { value: 0 },
    uOpacite: { value: 1 },
    uRegard: { value: new Vector2() },
    uOr: { value: new Vector3(OR.r, OR.g, OR.b) },
  };
  const materiauPhoto = new ShaderMaterial({
    uniforms: uniformesPhoto,
    vertexShader: vertexPhoto,
    fragmentShader: fragmentPhoto,
    transparent: true,
    depthWrite: false,
  });
  const materiauArche = new MeshStandardMaterial({ color: OR, metalness: 1, roughness: 0.28, envMapIntensity: 1.3 });
  const uniformesRubans = { uTemps: { value: 0 }, uConvergence: { value: 0 }, uRayonCible: { value: 0.2 } };
  const materiauxRubans = [0, 1, 2, 3].map((i) => materiauRuban(uniformesRubans, i * 1.9, i * 0.07));
  const texPampa = texturePampa();
  const materiauPampa = new MeshBasicMaterial({ color: new Color('#b48a45'), map: texPampa, transparent: true, depthWrite: false, opacity: 0.55, side: DoubleSide, toneMapped: false });

  // Tout ce qui dépend de la taille de l'écran est (re)fabriqué ici
  const groupe = new Group();
  scene.add(groupe);
  let geo = null; // mesures de la scène
  let pampa = null;
  let nombrePampa = mobile ? 40 : 52;
  const instances = [];

  function vider() {
    for (const enfant of [...groupe.children]) {
      enfant.geometry?.dispose();
      groupe.remove(enfant);
    }
    pampa = null;
  }

  function mesurer() {
    vider();
    const s = scene3d.getBoundingClientRect();
    const a = arche.getBoundingClientRect();
    const L = s.width;
    const H = s.height;
    rendu.setSize(L, H, false);
    camera.aspect = L / H;
    camera.updateProjectionMatrix();

    // Pixels de la page → unités de la scène, dans le plan de l'arche (z = 0)
    const k = (2 * Z0 * TAN) / H;
    const W = a.width * k;
    const Ha = a.height * k;
    const cx = (a.left - s.left + a.width / 2 - L / 2) * k;
    const bas = -(a.bottom - s.top - H / 2) * k; // y du bas de l'arche
    const centreY = bas + Ha / 2;

    // Arche dorée (axe du tube = axe du liseré de la page) + filet intérieur plus fin
    const epais = W * 0.022;
    const courbe = new CourbeArche(W - W / 64, Ha - W / 128);
    const tube = new Mesh(new TubeGeometry(courbe, 180, epais, 14, false), materiauArche);
    tube.position.set(cx, bas, 0);
    const courbeInt = new CourbeArche(W * 0.9, Ha - W * 0.05);
    const filet = new Mesh(new TubeGeometry(courbeInt, 160, epais * 0.22, 8, false), materiauArche);
    filet.position.set(cx, bas, 0.02);
    // Photo (juste à l'intérieur du liseré, comme .intro__photo)
    const Wp = W * (1 - 0.032);
    const Hp = Ha - W * 0.016;
    const photo = new Mesh(new PlaneGeometry(Wp, Hp), materiauPhoto);
    photo.position.set(cx, bas + Hp / 2, -0.01);
    uniformesPhoto.uAspect.value = Wp / Hp;
    groupe.add(photo, tube, filet);

    // Trajet de la caméra
    const z1 = Z0 * 1.12; // petit recul
    const hv1 = z1 * TAN;
    const margeBas = (mobile ? 0.14 : 0.06) * 2 * hv1; // l'arche descend, « Bienvenue » prend place au-dessus
    const zFin = -2.6;
    geo = {
      L,
      H,
      cx,
      bas,
      haut: bas + Ha,
      centreY,
      depart: new Vector3(0, 0, Z0),
      recul: new Vector3(cx, bas + hv1 - margeBas, z1),
      seuil: new Vector3(cx, centreY, 0.9),
      fin: new Vector3(cx, centreY, zFin),
    };

    // Le fil final : vertical, au centre de l'écran, de la mi-hauteur jusqu'en dessous du bord bas
    const distanceFil = 2.4;
    const zFil = zFin - distanceFil;
    const hvFil = distanceFil * TAN;
    const pixelsParUnite = H / (2 * hvFil);
    const rayonRuban = 0.0065;
    uniformesRubans.uRayonCible.value = 0.8 / pixelsParUnite / rayonRuban; // ≈ 1,6 px d'épaisseur, comme le fil de la page
    const cibleFil = (u) => new Vector3(cx, centreY + hvFil * 0.02 - u * hvFil * 1.6, zFil);

    // Quatre rubans, de part et d'autre du trajet de la caméra, inspirés des lignes des vitres
    const spec = [
      { cote: -1, hauteur: 0.55, ecart: 0.9 },
      { cote: 1, hauteur: 0.25, ecart: 1.1 },
      { cote: -1, hauteur: -0.45, ecart: 1.4 },
      { cote: 1, hauteur: -0.7, ecart: 0.75 },
    ];
    const etroit = Math.min(1, Math.sqrt(L / H / 1.4)); // écran en portrait : rubans plus rapprochés
    spec.forEach(({ cote, hauteur, ecart }, i) => {
      const points = [];
      for (let j = 0; j <= 7; j++) {
        const z = 8.5 - j * 2.3;
        const t = borner((Z0 - z) / (Z0 - zFin));
        const ax = melange(0, cx, Math.min(1, t * 1.6));
        const ay = melange(0, centreY, t);
        // plus large devant l'arche ; derrière, les rubans se resserrent vers le centre de l'écran
        const ouverture = (0.6 + Math.max(0, z) * 0.12 + Math.max(0, -z) * 0.02) * etroit;
        points.push(
          new Vector3(
            ax + cote * ecart * ouverture * (0.8 + 0.35 * Math.sin(j * 1.3 + i)) + (z > -1.5 && z < 3.5 ? cote * W * 0.8 : 0), // s'écarte pour ne pas masquer la photo
            ay + hauteur * ouverture * 1.6 + Math.cos(j * 0.9 + i * 2.1) * 0.35,
            z,
          ),
        );
      }
      const courbeRuban = new CatmullRomCurve3(points, false, 'centripetal');
      groupe.add(new Mesh(tubeRuban(courbeRuban, cibleFil, 260, rayonRuban), materiauxRubans[i]));
    });

    // Brins de pampa : autour du trajet, jamais devant la photo au départ
    pampa = new InstancedMesh(new PlaneGeometry(0.22, 0.44), materiauPampa, 80);
    instances.length = 0;
    let graine = 11;
    const hasard = () => ((graine = (graine * 16807) % 2147483647) / 2147483647);
    while (instances.length < 80) {
      const z = -5 + hasard() * 12;
      const t = borner((Z0 - z) / (Z0 - zFin));
      const x = melange(0, cx, t) + (hasard() * 2 - 1) * (2.2 + Math.abs(z) * 0.35);
      const y = melange(0, centreY, t) + (hasard() * 2 - 1) * (1.6 + Math.abs(z) * 0.25);
      const devantPhoto = Math.abs(x - cx) < W * 0.7 && y > bas - 0.3 && y < bas + Ha + 0.3 && z > -0.5;
      if (devantPhoto) continue;
      instances.push({ x, y, z, taille: 0.6 + hasard() * 0.9, angle: (hasard() - 0.5) * 1.2, vitesse: 0.15 + hasard() * 0.3, phase: hasard() * 6.28 });
    }
    pampa.count = nombrePampa;
    groupe.add(pampa);
  }

  // --- Animation
  const regard = suivreLeRegard();
  const objet = new Object3D();
  const position = new Vector3();
  const projete = new Vector3();
  let sectionHaut = 0;
  let sectionCourse = 1;
  const mesurerDefilement = () => {
    sectionHaut = section.getBoundingClientRect().top + scrollY;
    sectionCourse = Math.max(1, section.offsetHeight - scene3d.offsetHeight);
  };

  const hauteurEntete = document.querySelector('.entete')?.offsetHeight ?? 64;
  let titreVisible = true;
  let bienvenueVisible = false;
  function rendre(tMs) {
    const t = tMs / 1000;
    const p = borner((scrollY - sectionHaut) / sectionCourse);
    const e = etatSeuil(p);

    // Caméra : recul → plongée vers le seuil → au-delà
    position.lerpVectors(geo.depart, geo.recul, e.recul);
    if (e.approche > 0) position.lerp(geo.seuil, e.approche);
    if (e.franchir > 0) position.lerpVectors(geo.seuil, geo.fin, e.franchir);
    const r = regard.lire(t);
    const calme = 1 - e.convergence; // à la fin, le fil doit être parfaitement centré
    camera.position.set(position.x + r.x * 0.08 * calme, position.y - r.y * 0.05 * calme, position.z);

    uniformesPhoto.uPhoto.value = e.photo;
    uniformesPhoto.uOpacite.value = e.photoOpacite;
    uniformesPhoto.uRegard.value.copy(r);
    uniformesRubans.uTemps.value = t;
    uniformesRubans.uConvergence.value = e.convergence;

    // Brins de pampa qui dérivent doucement (et s'effacent quand le fil se forme)
    if (pampa) {
      for (let i = 0; i < pampa.count; i++) {
        const b = instances[i];
        objet.position.set(b.x + Math.sin(t * b.vitesse + b.phase) * 0.25, b.y + Math.sin(t * b.vitesse * 0.7 + b.phase * 2) * 0.18, b.z);
        objet.rotation.set(0, 0, b.angle + Math.sin(t * b.vitesse + b.phase) * 0.25);
        objet.scale.setScalar(b.taille);
        objet.updateMatrix();
        pampa.setMatrixAt(i, objet.matrix);
      }
      pampa.instanceMatrix.needsUpdate = true;
      materiauPampa.opacity = 0.55 * (1 - e.convergence * 0.85);
    }

    rendu.render(scene, camera);

    // Textes HTML par-dessus : titre, « Faites défiler », « Bienvenue » au-dessus de l'arche
    titre.style.opacity = e.titre;
    const tv = e.titre > 0.02;
    if (tv !== titreVisible) {
      titreVisible = tv;
      titre.style.visibility = tv ? '' : 'hidden'; // effacé = plus atteignable au clavier
    }
    if (defiler) defiler.style.opacity = 0.6 * e.defiler;

    projete.set(geo.cx, geo.haut, 0).project(camera);
    const hautArche = ((1 - projete.y) / 2) * geo.H;
    const place = hautArche - hauteurEntete; // espace libre entre l'en-tête et le haut de l'arche
    const opaciteB = e.bienvenue * borner((place - bienvenue.offsetHeight) / 60);
    const bv = opaciteB > 0.01;
    if (bv !== bienvenueVisible) {
      bienvenueVisible = bv;
      bienvenue.style.visibility = bv ? 'visible' : 'hidden';
    }
    if (bv) {
      const x = ((projete.x + 1) / 2) * geo.L;
      bienvenue.style.opacity = opaciteB;
      bienvenue.style.transform = `translate(${x - bienvenue.offsetWidth / 2}px, ${hautArche - bienvenue.offsetHeight - 6}px)`;
    }
  }

  // --- Mise en route
  mesurer();
  mesurerDefilement();
  rendu.compile(scene, camera);
  rendre(performance.now());
  section.classList.add('intro--3d');
  section.dataset.intro3d = 'pret';

  // Qualité : si l'appareil peine, on allège ; s'il peine encore, version fixe
  const fps = compteur();
  let allege = false;
  let enMarche = false;
  let arrete = false;
  const boucle = (tMs) => {
    rendre(tMs);
    const mesure = fps.tic(tMs);
    if (mesure == null) return;
    section.dataset.fps = Math.round(mesure);
    if (mesure >= 40 || arrete || force) return fps.remettre(); // ?intro=3d : jamais de repli (démo, tests)
    if (!allege) {
      allege = true;
      ratioPixels = 1;
      rendu.setPixelRatio(1);
      nombrePampa = 20;
      if (pampa) pampa.count = 20;
      fps.remettre();
    } else {
      detruire();
      repli();
    }
  };
  const demarrer = () => {
    if (enMarche || arrete) return;
    enMarche = true;
    fps.remettre();
    rendu.setAnimationLoop(boucle);
  };
  const pause = () => {
    enMarche = false;
    rendu.setAnimationLoop(null);
  };

  // Rendu seulement quand la scène est à l'écran ; une fois l'intro passée, tout est libéré
  const visibilite = new IntersectionObserver(([entree]) => {
    if (entree.isIntersecting) demarrer();
    else {
      pause();
      if (scrollY > sectionHaut + section.offsetHeight - 1) detruire();
    }
  });
  visibilite.observe(section);
  const auRedimensionnement = new ResizeObserver(() => {
    mesurer();
    mesurerDefilement();
  });
  auRedimensionnement.observe(scene3d);

  function detruire() {
    if (arrete) return;
    arrete = true;
    pause();
    visibilite.disconnect();
    auRedimensionnement.disconnect();
    regard.arreter();
    vider();
    [...textures, ...profondeurs, texPampa].forEach((t) => t.dispose());
    [materiauPhoto, materiauArche, materiauPampa, ...materiauxRubans].forEach((m) => m.dispose());
    scene.environment?.dispose();
    pmrem.dispose();
    rendu.dispose();
    rendu.forceContextLoss();
    toile.remove();
    section.classList.remove('intro--3d');
    section.dataset.intro3d = 'termine';
    titre.style.opacity = '';
    titre.style.visibility = '';
    bienvenue.style.visibility = 'hidden';
  }
  return { detruire, estArrete: () => arrete };
}

// Lance la scène, la libère une fois l'intro passée et la recrée si l'on remonte
export async function lancerSeuil(section, { repli, force = false }) {
  let instance = await construire(section, { repli, force });
  let enCours = false;
  const relancer = new IntersectionObserver(async ([entree]) => {
    if (!entree.isIntersecting || enCours || (instance && !instance.estArrete())) return;
    if (section.dataset.introMode !== '3d') return relancer.disconnect();
    enCours = true;
    try {
      instance = await construire(section, { repli, force });
    } catch {
      repli();
    }
    enCours = false;
  });
  relancer.observe(section);
}
