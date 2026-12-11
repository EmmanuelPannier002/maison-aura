// Intro « Pousser la porte » : captures à 0 %, 50 % et 100 % du défilement,
// sur chaque appareil, en version simple et en version 3D, + vérifications.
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

// Place le défilement à une fraction de l'intro, puis attend la fin du lissage
async function allerA(page, fraction) {
  await page.evaluate((f) => {
    const s = document.querySelector('#accueil');
    const course = s.offsetHeight - innerHeight;
    window.scrollTo({ top: s.offsetTop + course * f, behavior: 'instant' });
  }, fraction);
  await expect
    .poll(() => page.evaluate(() => Number(document.querySelector('#accueil').dataset.avancement)), { timeout: 5000 })
    .toBeCloseTo(fraction, 2);
  await page.waitForTimeout(150);
}

async function preparer(page, mode) {
  page.on('pageerror', (e) => console.log('ERREUR', e.message));
  await page.goto(`/?intro=${mode}`);
  await page.evaluate(() => Promise.all([...document.querySelectorAll('.intro img')].map((i) => i.decode().catch(() => {}))));
  await page.evaluate(() => document.fonts.ready);
  if (mode === '3d') {
    await expect(page.locator('#accueil')).toHaveAttribute('data-intro3d', 'pret', { timeout: 15000 });
  }
  await page.waitForTimeout(2600); // fin du tracé des lignes et de l'apparition du titre
}

for (const mode of ['simple', '3d']) {
  for (const a of APPAREILS) {
    test(`intro ${mode} — ${a.nom}`, async ({ browser }) => {
      const contexte = await contexteDe(browser, a);
      const page = await contexte.newPage();
      await preparer(page, mode);
      for (const f of [0, 0.5, 1]) {
        await allerA(page, f);
        await page.screenshot({ path: `captures/intro-${mode}-${a.nom}-${f * 100}.png` });
      }
      await contexte.close();
    });
  }
}

test('mouvement réduit : fondus sans zoom, titre visible tout de suite', async ({ browser }) => {
  const a = APPAREILS[0];
  const contexte = await contexteDe(browser, a, { reducedMotion: 'reduce' });
  const page = await contexte.newPage();
  await page.goto('/');
  const intro = page.locator('#accueil');
  await expect(intro).toHaveAttribute('data-intro-mode', 'doux');
  await expect(page.locator('#intro-titre')).toBeVisible();
  await expect(intro).not.toHaveAttribute('data-intro3d', /.*/);
  await page.screenshot({ path: `captures/intro-doux-${a.nom}-0.png` });
  await allerA(page, 0.5);
  const transforms = await page.$$eval('.intro__image', (els) => els.map((e) => e.style.transform));
  expect(transforms.every((t) => t === '')).toBe(true);
  await page.screenshot({ path: `captures/intro-doux-${a.nom}-50.png` });
  await contexte.close();
});

test('« Passer l’intro » mène au manifeste et y place le focus', async ({ browser }) => {
  const contexte = await contexteDe(browser, APPAREILS[3]);
  const page = await contexte.newPage();
  await page.goto('/?intro=simple');
  await page.getByRole('button', { name: 'Passer l’intro' }).click();
  await expect(page.locator('#manifeste-titre')).toBeFocused();
  await expect(page.locator('#manifeste-titre')).toBeInViewport();
  await contexte.close();
});

test('le titre et ses boutons sortent du parcours clavier une fois effacés', async ({ browser }) => {
  const contexte = await contexteDe(browser, APPAREILS[3]);
  const page = await contexte.newPage();
  await page.goto('/?intro=simple');
  await allerA(page, 0.5);
  await expect(page.locator('.intro__contenu')).toHaveCSS('visibility', 'hidden');
  await contexte.close();
});

test('sans séquence (?intro=fixe) : la photo fixe et le titre, sans hauteur ajoutée', async ({ browser }) => {
  const a = APPAREILS[0];
  const contexte = await contexteDe(browser, a);
  const page = await contexte.newPage();
  await page.goto('/?intro=fixe');
  await expect(page.locator('.intro__passer')).toBeHidden();
  const hauteur = await page.locator('#accueil').evaluate((s) => s.offsetHeight);
  expect(hauteur).toBeLessThanOrEqual(a.height);
  await contexte.close();
});
