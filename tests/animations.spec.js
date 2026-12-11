// Animations globales : fil doré (ordinateur), apparitions, mouvement réduit
import { test, expect } from '@playwright/test';

const versLeBas = (page, fraction) =>
  page.evaluate((f) => window.scrollTo({ top: document.body.scrollHeight * f, behavior: 'instant' }), fraction);

// Part du fil doré déjà tracée (0 à 1), tous segments confondus
const partTracee = (page) =>
  page.evaluate(() => {
    let total = 0;
    let trace = 0;
    for (const t of document.querySelectorAll('.fil-dore__trace')) {
      const L = t.getTotalLength();
      total += L;
      trace += L - (parseFloat(t.style.strokeDashoffset) || 0);
    }
    return trace / total;
  });

test('ordinateur : le fil doré se trace au fil du défilement', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/?intro=fixe');
  await expect(page.locator('.fil-dore')).toHaveCount(1);
  expect(await page.locator('.fil-dore__trace').count()).toBeGreaterThan(3); // découpé en segments
  expect(await partTracee(page)).toBeLessThan(0.02);
  await versLeBas(page, 0.45);
  await page.waitForTimeout(900);
  const milieu = await partTracee(page);
  expect(milieu).toBeGreaterThan(0.2);
  expect(milieu).toBeLessThan(0.8);
  await versLeBas(page, 1);
  await page.waitForTimeout(900);
  expect(await partTracee(page)).toBeGreaterThan(0.99);
});

test('téléphone : pas de fil, mais les ornements se dessinent', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?intro=fixe');
  await expect(page.locator('.fil-dore')).toHaveCount(0);
  await page.locator('#signatures .ornement').scrollIntoViewIfNeeded();
  await page.waitForTimeout(1500);
  const offset = await page.locator('#signatures .ornement path').evaluate((p) => getComputedStyle(p).strokeDashoffset);
  expect(parseFloat(offset)).toBeCloseTo(0, 2);
});

test('les contenus apparaissent bien (rien ne reste invisible)', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/?intro=fixe');
  for (let f = 0; f <= 1; f += 0.1) {
    await versLeBas(page, f);
    await page.waitForTimeout(120);
  }
  await page.waitForTimeout(1600);
  const invisibles = await page.$$eval('main section:not(.intro) *', (els) =>
    els.filter((e) => e.checkVisibility() && getComputedStyle(e).opacity === '0' && e.type !== 'radio').map((e) => e.tagName + '.' + e.className + ' < ' + e.parentElement.className),
  );
  expect(invisibles).toEqual([]);
});

test('mouvement réduit : tout est visible, le fil est tracé d’emblée', async ({ browser }) => {
  const contexte = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const page = await contexte.newPage();
  await page.goto('/');
  await expect.poll(() => partTracee(page), { timeout: 5000 }).toBeGreaterThan(0.99);
  const caches = await page.$$eval('.pilier, .carte-arche, .etape, .section__tete > *', (els) =>
    els.filter((e) => getComputedStyle(e).opacity !== '1').length,
  );
  expect(caches).toBe(0);
  await contexte.close();
});

test('petit ordinateur (1024 px) : pas de fil, les marges sont trop étroites', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto('/?intro=fixe');
  await expect(page.locator('.fil-dore')).toHaveCount(0);
});
