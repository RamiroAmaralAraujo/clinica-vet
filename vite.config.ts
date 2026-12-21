import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// "base" relativo para funcionar no GitHub Pages (https://usuario.github.io/repositorio/).
// Duas páginas: o jogo (index.html) e o protótipo visual 2.5D (prototipo/index.html).
export default defineConfig({
  base: './',
  build: {
    chunkSizeWarningLimit: 2000,
    rollupOptions: {
      input: {
        jogo: resolve(__dirname, 'index.html'),
        prototipo: resolve(__dirname, 'prototipo/index.html'),
      },
    },
  },
});
