import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
const m = f => path.resolve(__dirname, 'mock', f);
export default defineConfig({
  define: { __BUILD__: JSON.stringify(new Date().toISOString()) },
  plugins: [react()],
  resolve: { alias: [
    { find: /^firebase\/app$/, replacement: m('app.js') }, { find: /^firebase\/auth$/, replacement: m('auth.js') },
    { find: /^firebase\/firestore$/, replacement: m('firestore.js') } ] },
  build: { outDir: 'dist-mock', rollupOptions: { input: { main: 'index.html', explore: 'explore/index.html' } } }
});
