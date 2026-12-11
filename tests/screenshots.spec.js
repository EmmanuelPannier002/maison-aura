// Captures d'écran pleine page sur chaque appareil → dossier captures/
import { test } from '@playwright/test';
import { APPAREILS, chargerToutLaPage } from './appareils.js';

for (const a of APPAREILS) {
  test(`capture ${a.nom}`, async ({ browser }) => {
    const contexte = await browser.newContext({
      viewport: { width: a.width, height: a.height },
      deviceScaleFactor: a.mobile ? 2 : 1,
      isMobile: a.mobile,
      hasTouch: a.mobile,
      locale: 'fr-FR',
      timezoneId: 'Europe/Paris',
    });
    const page = await contexte.newPage();
    await page.goto('/');
    await chargerToutLaPage(page);
    await page.screenshot({ path: `captures/${a.nom}-ecran.png` });
    await page.screenshot({ path: `captures/${a.nom}-pleine-page.png`, fullPage: true });

    if (a.mobile) {
      // Menu burger ouvert
      await page.click('.burger');
      await page.waitForTimeout(400); // fin de l'animation de la croix
      await page.screenshot({ path: `captures/${a.nom}-menu.png` });
    }
    await contexte.close();
  });
}

// Une capture par section (en haut de chaque section, sous l'en-tête), sur chaque appareil
for (const a of APPAREILS) {
  test(`sections ${a.nom}`, async ({ browser }) => {
    const contexte = await browser.newContext({
      viewport: { width: a.width, height: a.height },
      deviceScaleFactor: a.mobile ? 2 : 1,
      isMobile: a.mobile,
      hasTouch: a.mobile,
      locale: 'fr-FR',
      timezoneId: 'Europe/Paris',
    });
    const page = await contexte.newPage();
    await page.goto('/');
    await chargerToutLaPage(page);
    const ids = await page.$$eval('main > section[id]:not(.intro), footer', (els) => els.map((e) => e.id || 'pied'));
    for (const [i, id] of ids.entries()) {
      await page.evaluate((id) => {
        const el = id === 'pied' ? document.querySelector('footer') : document.getElementById(id);
        const haut = el.getBoundingClientRect().top + scrollY - document.querySelector('.entete').offsetHeight;
        window.scrollTo({ top: haut, behavior: 'instant' });
      }, id);
      await page.waitForTimeout(500);
      await page.screenshot({ path: `captures/section-${a.nom}-${String(i + 1).padStart(2, '0')}-${id}.png` });
    }
    await contexte.close();
  });
}
