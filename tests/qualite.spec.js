// Contrôle qualité (étape 7) : sans WebGL, téléphone en paysage, navigation au clavier
import { test, expect } from '@playwright/test';

// Simule un navigateur sans WebGL (carte graphique absente ou désactivée)
const sansWebgl = () => {
  delete window.WebGLRenderingContext;
  delete window.WebGL2RenderingContext;
  const getContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...reste) {
    return /webgl/.test(type) ? null : getContext.call(this, type, ...reste);
  };
};

test('sans WebGL : la version fixe s’affiche, sans erreur', async ({ page }) => {
  const erreurs = [];
  page.on('pageerror', (e) => erreurs.push(e.message));
  await page.addInitScript(sansWebgl);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await page.waitForTimeout(2500);
  const intro = page.locator('#accueil');
  await expect(intro).toHaveAttribute('data-intro-mode', 'fixe');
  await expect(page.locator('.intro__toile')).toHaveCount(0);
  await expect(page.locator('html')).not.toHaveClass(/avec-intro/);
  expect(erreurs).toEqual([]);
});

test('sans WebGL mais 3D forcée (?intro=3d) : échec propre, retour à la version fixe', async ({ page }) => {
  await page.addInitScript(sansWebgl);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/?intro=3d');
  await page.waitForTimeout(3000);
  await expect(page.locator('.intro__toile')).toHaveCount(0);
  await expect(page.locator('#accueil')).not.toHaveClass(/intro--3d/);
  await expect(page.locator('.intro__photo img')).toBeVisible();
  await expect(page.locator('#accueil')).toHaveAttribute('data-intro-mode', 'fixe');
  await expect(page.locator('html')).not.toHaveClass(/avec-intro/);
});

for (const [largeur, hauteur] of [[844, 390], [780, 360]]) {
  test(`téléphone en paysage ${largeur}×${hauteur} : le titre et les boutons tiennent à l’écran`, async ({ browser }) => {
    const contexte = await browser.newContext({ viewport: { width: largeur, height: hauteur }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    const page = await contexte.newPage();
    await page.goto('/?intro=fixe');
    await page.waitForTimeout(2600);
    const enTete = await page.locator('.entete').boundingBox();
    const barre = await page.locator('.barre-mobile').boundingBox();
    for (const sel of ['#intro-titre', '.intro__actions']) {
      const boite = await page.locator(sel).boundingBox();
      expect(boite.y, `${sel} sous l’en-tête`).toBeGreaterThanOrEqual(enTete.y + enTete.height);
      expect(boite.y + boite.height, `${sel} au-dessus de la barre du bas`).toBeLessThanOrEqual(barre.y);
    }
    await page.screenshot({ path: `captures/paysage-${largeur}x${hauteur}.png` });
    await contexte.close();
  });
}

test('clavier : chaque élément atteint avec Tab est visible et bien entouré', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/?intro=fixe');
  await page.waitForTimeout(2600);
  const problemes = [];
  for (let i = 0; i < 45; i++) {
    await page.keyboard.press('Tab');
    await page.waitForTimeout(350); // fin du défilement doux jusqu'à l'élément
    const lire = () =>
      page.evaluate(() => {
        let el = document.activeElement;
        if (!el || el === document.body) return null;
        // bouton radio des filtres : invisible par conception, c'est la pilule (le span voisin) qui montre le focus
        if (el.type === 'radio') el = el.nextElementSibling;
        const s = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        let opaque = true;
        for (let n = el; n; n = n.parentElement) if (getComputedStyle(n).opacity === '0') opaque = false;
        return {
          nom: (el.textContent || el.getAttribute('aria-label') || el.tagName).trim().slice(0, 40),
          visible: el.checkVisibility({ visibilityProperty: true }) && opaque && r.width > 0,
          dansEcran: r.bottom > 0 && r.top < innerHeight,
          contour: s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0,
        };
      });
    let info = await lire();
    if (info && !info.dansEcran) {
      await page.waitForTimeout(600); // défilement plus long
      info = await lire();
    }
    if (!info) continue;
    if (!info.visible || !info.dansEcran || !info.contour) problemes.push(info);
  }
  expect(problemes).toEqual([]);
});
