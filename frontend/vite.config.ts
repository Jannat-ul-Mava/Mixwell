import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'Mixwell',
        short_name: 'Mixwell',
        description: 'Find the exact paint mix for any colour in your reference picture.',
        theme_color: '#2F44C8',
        background_color: '#FBFAF7',
        display: 'standalone',
        start_url: '.',
        icons: [
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }
        ]
      }
    })
  ],
  // The Python backend will run on :8000 during development.
  server: {
    proxy: { '/api': 'http://localhost:8000' }
  },
  test: {
    environment: 'node'
  }
});
