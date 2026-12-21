import { defineConfig } from 'vite';

// "base" relativo para funcionar no GitHub Pages (https://usuario.github.io/repositorio/).
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 2000 },
});
