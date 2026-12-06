import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'favicon.svg', 'logo-formapro.svg', 'fundo-mosaico.svg'],
      manifest: {
        name: 'FormaPro',
        short_name: 'FormaPro',
        description: 'Gestão de ciclos, formas e planejamento de paredes de concreto',
        theme_color: '#0f0f10',
        background_color: '#0f0f10',
        display: 'standalone',
        lang: 'pt-BR',
        start_url: './',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,png,svg}'] },
    }),
  ],
})
