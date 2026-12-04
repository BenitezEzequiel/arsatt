import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: process.env.GITHUB_ACTIONS ? '/arsatt/' : '/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['pwa-192.svg', 'pwa-512.svg'],
      manifest: {
        name: 'Bitácora Planta de Poder',
        short_name: 'Bitácora',
        description: 'Registro de trabajos de mantenimiento aeronáutico.',
        theme_color: '#101619',
        background_color: '#101619',
        display: 'standalone',
        start_url: './',
        icons: [
          { src: './pwa-192.svg', sizes: '192x192', type: 'image/svg+xml', purpose: 'any' },
          { src: './pwa-512.svg', sizes: '512x512', type: 'image/svg+xml', purpose: 'any' }
        ]
      }
    })
  ]
})