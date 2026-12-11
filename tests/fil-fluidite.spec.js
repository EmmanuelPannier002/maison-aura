// Fluidité du fil doré : on fait défiler la page en continu (ordinateur 1440×900)
// et on mesure le temps entre deux images affichées.
// Exigence : 95 % des images en moins de 17 ms (60 images/s), aucune au-delà de 50 ms.
import { test, expect } from '@playwright/test';

// Fait défiler de #manifeste jusqu'en bas, une image à la fois, et relève :
// - le temps entre deux images ;
// - la position de la pointe du fil à chaque image (pour repérer les sauts).
async function defiler(page) {
  return page.evaluate(
    () =>
      new Promise((resoudre) => {
        const depart = document.querySelector('#manifeste').offsetTop;
        const fin = document.documentElement.scrollHeight - innerHeight;
        window.scrollTo({ top: depart, behavior: 'instant' });
        const ecarts = [];
        const pointes = [];
        let precedent = 0;
        let y = depart;
        const tic = (t) => {
          if (precedent) ecarts.push(t - precedent);
          precedent = t;
          const pointe = document.querySelector('.fil-dore__pointe');
          if (pointe) pointes.push(Number(pointe.getAttribute('cy')));
          y += 14; // ≈ 840 px/s, un défilement soutenu
          window.scrollTo({ top: y, behavior: 'instant' });
          if (y < fin) requestAnimationFrame(tic);
          else resoudre({ ecarts, pointes });
        };
        requestAnimationFrame(tic);
      }),
  );
}

// Régularité de la pointe : part des images où elle reste immobile ou fait un bond (> 2× le pas habituel)
function sauts(pointes) {
  const pas = pointes.slice(1).map((v, i) => Math.abs(v - pointes[i]));
  const median = [...pas].sort((a, b) => a - b)[Math.floor(pas.length / 2)] || 1;
  const irreguliers = pas.filter((d) => d < 0.25 * median || d > 2 * median).length;
  return { median, part: irreguliers / Math.max(1, pas.length) };
}

function resumer(ecarts) {
  const tries = [...ecarts.slice(10)].sort((a, b) => a - b); // 10 premières images : mise en route
  return { tries, p95: tries[Math.floor(tries.length * 0.95)], max: tries.at(-1) };
}

test('fil doré : défilement continu fluide (1440×900)', async ({ page }, info) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await page.waitForTimeout(2500); // fin du chargement et de l'apparition de l'intro

  const { ecarts, pointes } = await defiler(page);
  const { tries, p95, max } = resumer(ecarts);
  const s = sauts(pointes);
  const resume = `${tries.length} images · 95 % < ${p95.toFixed(1)} ms · pire ${max.toFixed(1)} ms · ${tries.filter((d) => d > 17).length} images > 17 ms · pointe irrégulière sur ${(s.part * 100).toFixed(0)} % des images`;
  console.log(`FLUIDITÉ DU FIL : ${resume}`);
  info.annotations.push({ type: 'fluidité', description: resume });

  expect(p95, '95 % des images doivent durer moins de 17 ms').toBeLessThan(17);
  expect(max, 'aucune image ne doit dépasser 50 ms').toBeLessThan(50);
});

// Mesure complémentaire : processeur ralenti ×4 (ordinateur portable modeste)
test('fil doré : mesure avec processeur ralenti ×4', async ({ page, context }, info) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await page.waitForTimeout(2500);
  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const { ecarts, pointes } = await defiler(page);
  const { tries, p95, max } = resumer(ecarts);
  const s = sauts(pointes);
  const resume = `${tries.length} images · 95 % < ${p95.toFixed(1)} ms · pire ${max.toFixed(1)} ms · ${tries.filter((d) => d > 17).length} images > 17 ms · pointe irrégulière sur ${(s.part * 100).toFixed(0)} % des images`;
  console.log(`FLUIDITÉ DU FIL (CPU ×4) : ${resume}`);
  info.annotations.push({ type: 'fluidité CPU ×4', description: resume });
});

// Le tracé ne passe jamais sur le contenu des sections (seulement dans les marges et les espaces vides).
// Les blocs colorés (avis, carte cadeau) passent devant le fil : il peut glisser derrière eux.
for (const [largeur, hauteur] of [[1280, 800], [1440, 900], [1920, 1080]]) {
  test(`fil doré : ne touche aucun contenu (${largeur}×${hauteur})`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: hauteur });
    await page.emulateMedia({ reducedMotion: 'reduce' }); // tracé complet, sans animation
    await page.goto('/?intro=fixe');
    await page.waitForTimeout(1500);
    const touches = await page.evaluate(() => {
      const blocs = [...document.querySelectorAll('main > section.section:not(.avis):not(.offrir) > *')]
        .filter((el) => el.getClientRects().length)
        .map((el) => ({ nom: `${el.parentElement.id || el.parentElement.className} > ${el.className}`, b: el.getBoundingClientRect() }));
      const traces = [...document.querySelectorAll('.fil-dore__trace')];
      if (!traces.length) return ['aucun fil trouvé'];
      const res = [];
      for (const trace of traces) {
        const m = trace.getScreenCTM();
        const L = trace.getTotalLength();
        for (let l = 0; l <= L; l += 4) {
          const p = trace.getPointAtLength(l).matrixTransform(m);
          for (const { nom, b } of blocs) {
            if (p.x > b.left + 1 && p.x < b.right - 1 && p.y > b.top + 1 && p.y < b.bottom - 1) res.push(`${nom} @ (${p.x.toFixed(0)}, ${(p.y + scrollY).toFixed(0)})`);
          }
        }
      }
      return [...new Set(res.map((r) => r.split(' @')[0]))].map((n) => `${n} : ${res.filter((r) => r.startsWith(n)).length} points, ex. ${res.find((r) => r.startsWith(n))}`);
    });
    expect(touches).toEqual([]);
  });
}
