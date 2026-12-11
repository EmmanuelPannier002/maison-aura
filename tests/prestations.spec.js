// Filtres des prestations et horaires, dans un vrai navigateur
import { test, expect } from '@playwright/test';

test('filtres : pilule Head Spa + texture crépus', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#prestations');
  const carte = page.locator('#liste-prestations');

  await carte.getByRole('radio', { name: 'Head Spa', exact: true }).click();
  await carte.getByRole('radio', { name: 'Frisés / Crépus' }).click();
  await expect(carte.locator('.famille')).toHaveCount(1);
  await expect(carte.locator('.famille')).toHaveAttribute('open', '');
  await expect(carte.locator('.presta')).toHaveCount(4);
  await expect(page.locator('#prestations-compte')).toHaveText('4 prestations affichées pour cheveux frisés / crépus');
  await carte.scrollIntoViewIfNeeded();
  await page.waitForTimeout(500); // fin des transitions de couleur
  await page.screenshot({ path: 'captures/prestations-iphone-filtre.png' });
});

test('filtres utilisables au clavier (flèches)', async ({ page }) => {
  await page.goto('/#prestations');
  await page.locator('input[name="filtre-famille"][value="toutes"]').focus();
  await page.keyboard.press('ArrowRight'); // → Coiffage
  await expect(page.locator('input[name="filtre-famille"][value="coiffage"]')).toBeChecked();
  await expect(page.locator('.famille')).toHaveCount(1);
});

test('« Voir les tarifs » d’une texture règle le filtre', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-filtre-texture="boucles"]').click();
  await expect(page.locator('input[name="filtre-texture"][value="boucles"]')).toBeChecked();
  await expect(page.locator('.presta[data-texture="lisses"]')).toHaveCount(0);
});

test('« Découvrir » Colorimétrie ouvre la pilule Couleur', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await page.locator('[data-filtre-famille="colorimetrie"]').click();
  await expect(page.locator('input[name="filtre-famille"][value="couleur"]')).toBeChecked();
  await expect(page.locator('.famille[data-famille="colorimetrie"]')).toHaveAttribute('open', '');
  await page.waitForTimeout(800);
  await page.screenshot({ path: 'captures/prestations-desktop-couleur.png' });
});

test('horaires : un mardi à 10 h, le salon est ouvert', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-08T09:00:00Z'));
  await page.goto('/#infos');
  await expect(page.locator('#horaires-statut')).toHaveText('Ouvert maintenant · jusqu’à 19 h');
  await expect(page.locator('.horaires__ligne.est-aujourdhui dt')).toContainText('Mardi');
});

test('horaires : un dimanche, le salon est fermé', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.setFixedTime(new Date('2026-12-13T11:00:00Z'));
  await page.goto('/#infos');
  await expect(page.locator('#horaires-statut')).toHaveText('Fermé · ouvre demain à 10 h 30');
  await page.locator('#horaires-statut').scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'captures/horaires-iphone-dimanche.png' });
});
