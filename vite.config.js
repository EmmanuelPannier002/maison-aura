// Configuration de Vite (le serveur de développement + l'outil de build).
import { defineConfig } from 'vite';

export default defineConfig(({ command }) => ({
  // Sur GitHub Pages, le site vit dans le sous-dossier /maison-aura/.
  // En développement (npm run dev), on reste à la racine : http://localhost:5173/
  base: command === 'build' ? '/maison-aura/' : '/',
  server: {
    port: 5173,
  },
}));
