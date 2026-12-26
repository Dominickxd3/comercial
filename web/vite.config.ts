import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

/** En producción la clave de Google Maps no va en el JavaScript: la página la lee de /config-mapa.js, que existe solo en el servidor. */
const claveDelMapa: Plugin = {
  name: 'config-mapa',
  apply: 'build',
  transformIndexHtml: () => [{ tag: 'script', attrs: { src: '/config-mapa.js' }, injectTo: 'head-prepend' }],
};

export default defineConfig({
  plugins: [react(), claveDelMapa],
  server: { port: 5174, strictPort: true, proxy: { '/api': { target: 'http://127.0.0.1:3100', ws: true } } },
  build: { rollupOptions: { output: { // Los nombres no dicen qué pantalla es cada archivo
    entryFileNames: 'assets/[hash].js', chunkFileNames: 'assets/[hash].js', assetFileNames: 'assets/[hash][extname]',
    manualChunks: { react: ['react', 'react-dom', 'react-router-dom'] } } } },
});
