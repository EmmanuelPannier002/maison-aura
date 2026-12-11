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
