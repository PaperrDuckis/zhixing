import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
export default defineConfig({
  base: './',
  plugins: [react(), tailwind(), VitePWA({
    registerType: 'prompt', includeAssets: ['icons/*.png', 'icons/*.svg'],
    manifest: { id: 'zhixing', name: '知行 Zhixing', short_name: '知行', description: 'Learn Chinese. Live Chinese.', lang: 'en', start_url: './', scope: './', display: 'standalone', orientation: 'any', background_color: '#F8F7F3', theme_color: '#F8F7F3', categories: ['education'],
      icons: [{ src: 'icons/192.png', sizes: '192x192', type: 'image/png' }, { src: 'icons/512.png', sizes: '512x512', type: 'image/png' }, { src: 'icons/maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] },
    workbox: {
      globPatterns: ['**/*.{js,css,html,svg,png}', 'content/**/*.json', 'audio/index.json'], globIgnores: ['content/strokes-*.json'], maximumFileSizeToCacheInBytes: 8e6, navigateFallback: 'index.html', navigateFallbackDenylist: [/^\/api\//],
      runtimeCaching: [
        // iOS asks for audio with Range headers, so ranges must be served from the cached full file
        { urlPattern: ({ url }) => /\/audio\/.+\.mp3$/.test(url.pathname), handler: 'CacheFirst', options: { cacheName: 'zx-audio', rangeRequests: true, cacheableResponse: { statuses: [200] } } },
        { urlPattern: ({ url }) => /\/content\/strokes-/.test(url.pathname), handler: 'StaleWhileRevalidate', options: { cacheName: 'zx-strokes' } }] },
  })],
  test: { testTimeout: 60000, environment: 'node', setupFiles: ['test/setup.ts'], include: ['test/**/*.test.ts'] },
})
