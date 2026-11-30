/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

const BUILD_DATE = process.env.BUILD_LABEL ?? new Date().toISOString().slice(0, 16).replace('T', ' ')

export default defineConfig({
  // Relative asset paths so the build works under any sub-path (e.g. GitHub Pages /my-projects/).
  base: './',
  define: { __BUILD_DATE__: JSON.stringify(BUILD_DATE) },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'ספרדית ביום',
        short_name: 'ספרדית',
        description: 'לימוד ספרדית ארגנטינאית 10 עד 15 דקות ביום',
        lang: 'he',
        dir: 'rtl',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#fffbeb',
        theme_color: '#f97316',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        cleanupOutdatedCaches: true,
        // Activate a new version right away instead of waiting for every tab / the installed app to close.
        skipWaiting: true,
        clientsClaim: true,
        globPatterns: ['**/*.{js,css,html,svg,png,json}'],
      },
    }),
  ],
  test: {
    environment: 'node',
  },
})
