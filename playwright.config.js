// Configuration des tests dans un vrai navigateur (Playwright).
// Lancer : npm run screenshots   → captures dans le dossier captures/
//          npm run test:debordement → vérifie qu'aucune largeur ne déborde
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  testMatch: /.*\.spec\.js/,
  timeout: 60_000,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:5173',
    locale: 'fr-FR',
    timezoneId: 'Europe/Paris',
  },
  // Démarre le site tout seul s'il ne tourne pas déjà
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173',
    reuseExistingServer: true,
  },
});
