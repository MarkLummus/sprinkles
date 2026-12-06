import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    // Phase 15 (OFFL-01): the hand-written worker in app/sw/sw.js, with the build's file list
    // injected into it. The precache names only the app page, Vite's hashed files and the one
    // font folder, so a second HTML file staged later (a probe, a public page) can never enter
    // the list and fail every install. No devOptions: the worker is a build-only thing.
    // theme_color and background_color are JSON literals because a manifest cannot read a custom
    // property; both are --app-background in src/styles/tokens.css, and tests/pwa-config.test.js
    // fails if either moves. The icon and the manifest's words go to Mark with decision 12
    // (plan 15-06), so icons stays empty here.
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'sw',
      filename: 'sw.js',
      registerType: 'prompt',
      injectRegister: false,
      useCredentials: true,
      injectManifest: {
        globPatterns: ['index.html', 'assets/**/*.{js,css}', 'fonts/**/*.woff2'],
      },
      manifest: {
        name: 'Sprinkles',
        short_name: 'Sprinkles',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        theme_color: '#ffffff',
        background_color: '#ffffff',
        icons: [],
      },
    }),
  ],
})
