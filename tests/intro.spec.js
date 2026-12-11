// Intro « Le Seuil » : captures à 0, 25, 50, 75 et 100 % sur chaque appareil (3D et version fixe),
// et vérifications (repli, clavier, « Passer l'intro », libération de la 3D).
import { test, expect } from '@playwright/test';
import { APPAREILS } from './appareils.js';

const contexteDe = (browser, a, options = {}) =>
  browser.newContext({
    viewport: { width: a.width, height: a.height },
    deviceScaleFactor: a.mobile ? 2 : 1,
    isMobile: a.mobile,
    hasTouch: a.mobile,
    locale: 'fr-FR',
    timezoneId: 'Europe/Paris',
    ...options,
  });

async function allerA(page, fraction) {
  await page.evaluate((f) => {
    const s = document.querySelector('#accueil');
    window.scrollTo({ top: s.offsetTop + (s.offsetHeight - innerHeight) * f, behavior: 'instant' });
  }, fraction);
  await page.waitForTimeout(450);
}

async function preparer(page, mode) {
  const erreurs = [];
  page.on('pageerror', (e) => erreurs.push(e.message));
  await page.goto(`/?intro=${mode}`);
  await page.evaluate(() => document.fonts.ready);
  if (mode === '3d') await expect(page.locator('#accueil')).toHaveAttribute('data-intro3d', 'pret', { timeout: 20000 });
  await page.waitForTimeout(1800); // fin de l'apparition
  return erreurs;
}

for (const a of APPAREILS) {
  test(`intro 3D — ${a.nom}`, async ({ browser }) => {
    const contexte = await contexteDe(browser, a);
    const page = await contexte.newPage();
    const erreurs = await preparer(page, '3d');
    for (const f of [0, 0.25, 0.5, 0.75, 1]) {
      await allerA(page, f);
      await page.screenshot({ path: `captures/intro-3d-${a.nom}-${f * 100}.png` });
    }
    expect(erreurs).toEqual([]);
    await contexte.close();
  });

  test(`intro fixe — ${a.nom}`, async ({ browser }) => {
    const contexte = await contexteDe(browser, a);
    const page = await contexte.newPage();
    const erreurs = await preparer(page, 'fixe');
    await page.screenshot({ path: `captures/intro-fixe-${a.nom}.png` });
    // l'arche et le titre sont entiers, sous l'en-tête
    const entete = await page.locator('.entete').boundingBox();
    for (const sel of ['.intro__arche', '#intro-titre', '.intro__actions']) {
      const b = await page.locator(sel).boundingBox();
      expect(b.y, `${sel} sous l'en-tête`).toBeGreaterThanOrEqual(entete.y + entete.height - 1);
      expect(b.y + b.height, `${sel} dans l'écran`).toBeLessThanOrEqual(a.height);
    }
    expect(erreurs).toEqual([]);
    await contexte.close();
  });
}

test('« Bienvenue » s’affiche au-dessus de l’arche, sous l’en-tête', async ({ browser }) => {
  for (const a of [APPAREILS[0], APPAREILS[3]]) {
    const contexte = await contexteDe(browser, a);
    const page = await contexte.newPage();
    await preparer(page, '3d');
    await allerA(page, 0.29);
    const b = await page.locator('.intro__bienvenue').boundingBox();
    const entete = await page.locator('.entete').boundingBox();
    await expect(page.locator('.intro__bienvenue')).toHaveCSS('visibility', 'visible');
    expect(b.y).toBeGreaterThanOrEqual(entete.y + entete.height);
    await contexte.close();
  }
});

test('mouvement réduit : version fixe, rien d’épinglé, pas de 3D', async ({ browser }) => {
  const a = APPAREILS[0];
  const contexte = await contexteDe(browser, a, { reducedMotion: 'reduce' });
  const page = await contexte.newPage();
  await page.goto('/');
  const intro = page.locator('#accueil');
  await expect(intro).toHaveAttribute('data-intro-mode', 'fixe');
  await expect(page.locator('#intro-titre')).toBeVisible();
  await page.waitForTimeout(1500);
  await expect(page.locator('.intro__toile')).toHaveCount(0);
  expect(await intro.evaluate((s) => s.offsetHeight)).toBeLessThanOrEqual(a.height);
  await expect(page.locator('html')).not.toHaveClass(/avec-intro/);
  await contexte.close();
});

test('« Passer l’intro » mène au manifeste et y place le focus', async ({ browser }) => {
  const contexte = await contexteDe(browser, APPAREILS[3]);
  const page = await contexte.newPage();
  await page.goto('/?intro=3d');
  await page.getByRole('button', { name: 'Passer l’intro' }).click();
  await expect(page.locator('#manifeste-titre')).toBeFocused();
  await expect(page.locator('#manifeste-titre')).toBeInViewport();
  await contexte.close();
});

test('le titre et ses boutons sortent du parcours clavier une fois effacés', async ({ browser }) => {
  const contexte = await contexteDe(browser, APPAREILS[3]);
  const page = await contexte.newPage();
  await preparer(page, '3d');
  await allerA(page, 0.5);
  await expect(page.locator('.intro__contenu')).toHaveCSS('visibility', 'hidden');
  await allerA(page, 0);
  await expect(page.locator('.intro__contenu')).toHaveCSS('visibility', 'visible');
  await contexte.close();
});

test('la 3D est libérée une fois l’intro passée, et recréée si l’on remonte', async ({ browser }) => {
  const contexte = await contexteDe(browser, APPAREILS[3]);
  const page = await contexte.newPage();
  await preparer(page, '3d');
  await page.locator('#infos').scrollIntoViewIfNeeded();
  await expect(page.locator('#accueil')).toHaveAttribute('data-intro3d', 'termine');
  await expect(page.locator('.intro__toile')).toHaveCount(0);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await expect(page.locator('#accueil')).toHaveAttribute('data-intro3d', 'pret', { timeout: 15000 });
  await expect(page.locator('.intro__toile')).toHaveCount(1);
  await contexte.close();
});

test('version fixe (?intro=fixe) : sans hauteur ajoutée ni bouton « Passer »', async ({ browser }) => {
  const a = APPAREILS[0];
  const contexte = await contexteDe(browser, a);
  const page = await contexte.newPage();
  await page.goto('/?intro=fixe');
  await expect(page.locator('.intro__passer')).toBeHidden();
  expect(await page.locator('#accueil').evaluate((s) => s.offsetHeight)).toBeLessThanOrEqual(a.height);
  await contexte.close();
});

// Mesure du nombre d'images par seconde pendant le défilement de l'intro 3D
// (ordinateur, puis profil mobile avec processeur ralenti ×4). Le navigateur de test
// dessine la 3D sans carte graphique : les vrais appareils font mieux.
for (const [nom, a, ralenti] of [['ordinateur', APPAREILS[3], 1], ['mobile CPU ×4', APPAREILS[0], 4]]) {
  test(`images par seconde de l'intro — ${nom}`, async ({ browser }) => {
    const contexte = await contexteDe(browser, a);
    const page = await contexte.newPage();
    await preparer(page, '3d');
    const cdp = await contexte.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: ralenti });
    const mesure = await page.evaluate(async () => {
      const s = document.querySelector('#accueil');
      const course = s.offsetHeight - innerHeight;
      const durees = [];
      let t0 = performance.now();
      const debut = t0;
      await new Promise((fin) => {
        const pas = (t) => {
          durees.push(t - t0);
          t0 = t;
          const f = Math.min(1, (t - debut) / 4000);
          scrollTo(0, course * f * 0.95);
          if (f < 1) requestAnimationFrame(pas);
          else fin();
        };
        requestAnimationFrame(pas);
      });
      durees.shift();
      const moy = durees.reduce((x, y) => x + y, 0) / durees.length;
      const tri = [...durees].sort((x, y) => x - y);
      return { fps: Math.round(1000 / moy), p95: Math.round(tri[Math.floor(tri.length * 0.95)]), etat: s.dataset.intro3d };
    });
    console.log(`FPS INTRO (${nom}) : ${mesure.fps} images/s · 95 % des images < ${mesure.p95} ms · 3D ${mesure.etat}`);
    expect(mesure.etat).toBe('pret');
    await contexte.close();
  });
}
