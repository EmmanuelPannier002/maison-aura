// Les écrans sur lesquels on vérifie le site (voir le brief, §10)
export const APPAREILS = [
  { nom: 'iphone-14', width: 390, height: 844, mobile: true },
  { nom: 'android-petit', width: 360, height: 780, mobile: true },
  { nom: 'ipad', width: 768, height: 1024, mobile: true },
  { nom: 'desktop-1440', width: 1440, height: 900, mobile: false },
  { nom: 'desktop-1920', width: 1920, height: 1080, mobile: false },
];

// Toutes les largeurs à surveiller pour le débordement horizontal
export const LARGEURS = [320, 360, 390, 430, 768, 1024, 1280, 1440, 1920];

// Fait défiler toute la page pour charger les images « lazy »
export async function chargerToutLaPage(page) {
  await page.evaluate(async () => {
    // pour les captures, on charge toutes les photos tout de suite
    document.querySelectorAll('img[loading="lazy"]').forEach((i) => (i.loading = 'eager'));
    for (let y = 0; y < document.body.scrollHeight; y += innerHeight / 2) {
      window.scrollTo({ top: y, behavior: 'instant' });
      await new Promise((r) => setTimeout(r, 60));
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  });
  await page.waitForTimeout(1500); // fin des apparitions en douceur
  await page.waitForLoadState('networkidle');
  // attendre que chaque photo soit réellement décodée
  await page.evaluate(() =>
    Promise.race([
      Promise.all([...document.images].map((i) => i.decode().catch(() => {}))),
      new Promise((r) => setTimeout(r, 5000)),
    ]),
  );
  await page.evaluate(() => document.fonts.ready);
}
