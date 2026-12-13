import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  // Phase 16 (review K47): the central store is compiled in only when the build is made with
  // SPRINKLES_CENTRAL=on, which is the deploy (plan 16-20) and this phase's own walks. Dev, preview,
  // the Phase 13 board check, the Phase 15 walks and the ring test all build without it and open the
  // app as before Phase 16, and the copies at the preview address keep Export. A boolean comparison, so
  // no variable's text reaches the bundle; src/main.jsx is the one module that reads it.
  define: {
    __CENTRAL_STORE__: JSON.stringify(process.env.SPRINKLES_CENTRAL === 'on'),
  },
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
