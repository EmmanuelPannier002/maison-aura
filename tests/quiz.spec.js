// Le questionnaire dans un vrai navigateur (souris, clavier, téléphone)
import { test, expect } from '@playwright/test';

test.describe('questionnaire', () => {
  test('parcours complet sur téléphone → résultat + lien Planity', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/#quiz');
    const quiz = page.locator('#quiz-cadre');

    await quiz.getByRole('button', { name: 'Frisés / Crépus' }).click();
    await expect(quiz.getByRole('heading', { name: 'Votre longueur ?' })).toBeFocused();
    await quiz.getByRole('button', { name: 'Mi-longs / longs épais' }).click();
    await quiz.getByRole('button', { name: /Prendre soin/ }).click();

    await expect(quiz.getByRole('heading', { level: 3 })).toHaveText('Head Spa — Frisés/Crépus, mi-longs/longs épais');
    await expect(quiz).toContainText('158,40 €');
    await expect(page.locator('#quiz-annonce')).toContainText('Notre conseil');
    const lien = quiz.getByRole('link', { name: 'Réserver ce soin' });
    await expect(lien).toHaveAttribute('href', /^https:\/\/www\.planity\.com\//);
    await expect(lien).toHaveAttribute('target', '_blank');

    // Les cartes de réponse font au moins 48 px de haut
    await quiz.getByRole('button', { name: /Modifier/ }).click();
    const hauteur = await quiz.locator('.quiz__carte').first().evaluate((el) => el.getBoundingClientRect().height);
    expect(hauteur).toBeGreaterThanOrEqual(48);

    await page.screenshot({ path: 'captures/quiz-iphone-question.png' });
    await quiz.getByRole('button', { name: /Prendre soin/ }).click();
    await quiz.scrollIntoViewIfNeeded();
    await page.screenshot({ path: 'captures/quiz-iphone-resultat.png' });
  });

  test('« Je ne sais pas » → consultation directement', async ({ page }) => {
    await page.goto('/#quiz');
    const quiz = page.locator('#quiz-cadre');
    await quiz.getByRole('button', { name: 'Je ne sais pas' }).click();
    await expect(quiz.getByRole('heading', { level: 3 })).toHaveText('Consultation sur place');
    await expect(quiz).toContainText('32 €');
    await quiz.getByRole('button', { name: 'Recommencer' }).click();
    await expect(quiz.getByRole('heading', { name: 'Votre texture ?' })).toBeVisible();
  });

  test('utilisable entièrement au clavier', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/#quiz');
    const quiz = page.locator('#quiz-cadre');
    await quiz.getByRole('button', { name: 'Lisses' }).focus();
    await page.keyboard.press('Enter'); // texture
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter'); // 2e choix : Courts
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter'); // 1er choix : Me coiffer
    await expect(quiz.getByRole('heading', { level: 3 })).toHaveText('Lisses — Brushing, courts');
    await quiz.scrollIntoViewIfNeeded();
    await page.screenshot({ path: 'captures/quiz-desktop-resultat.png' });
  });
});
