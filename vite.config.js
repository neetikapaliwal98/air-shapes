import { defineConfig } from 'vite';

// GitHub Pages serves this site from /air-shapes/. Local dev stays at /.
export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? '/air-shapes/' : '/',
  build: {
    rollupOptions: {
      input: { main: 'index.html', shapes: 'shapes.html', flat: 'flat.html' },
    },
  },
}));
