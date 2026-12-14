import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  define: { __BUILD__: JSON.stringify(new Date().toISOString()) },
  build: { rollupOptions: { input: { main: 'index.html', explore: 'explore/index.html' } } },
  plugins: [
    react(),
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.js',
      registerType: 'autoUpdate',
      injectRegister: false,
      injectManifest: { globPatterns: ['**/*.{js,css,html,png,svg,woff2}'], globIgnores: ['explore/**', 'assets/explore-*', 'assets/Solar3D-*'], rollupFormat: 'iife', maximumFileSizeToCacheInBytes: 4000000 },
      manifest: {
        id: '/',
        name: 'Family',
        short_name: 'Family',
        description: 'Our family — birthdays, photos, plans and news from every corner of the world.',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'any',
        share_target: { action: '/', method: 'GET', params: { title: 'title', text: 'text', url: 'url' } },
        background_color: '#F6F2EA',
        theme_color: '#0F3F3C',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      devOptions: { enabled: false }
    })
  ]
});
