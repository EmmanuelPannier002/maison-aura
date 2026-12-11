// Vérifie qu'aucune largeur d'écran ne provoque de défilement horizontal
import { test, expect } from '@playwright/test';
import { LARGEURS, chargerToutLaPage } from './appareils.js';

for (const largeur of LARGEURS) {
  test(`pas de débordement à ${largeur} px`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: 900 });
    await page.goto('/');
    await chargerToutLaPage(page);
    const { scrollWidth, innerWidth, coupables } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      // Les éléments qui dépassent à droite (pour savoir quoi corriger)
      coupables: [...document.querySelectorAll('body *')]
        .filter((el) => el.getBoundingClientRect().right > window.innerWidth + 1 && !el.closest('.signatures__liste, .avis__liste, .pilules, .intro__lignes, .intro__photo'))
        .slice(0, 5)
        .map((el) => `${el.tagName.toLowerCase()}.${[...el.classList].join('.')}`),
    }));
    expect(coupables, `éléments qui dépassent : ${coupables.join(', ')}`).toEqual([]);
    expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
  });
}
