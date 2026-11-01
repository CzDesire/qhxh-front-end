import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import path from 'node:path';

// 本地联调可指向另一个后端实例（例如 mock 口语后端 8093），默认行为不变。
const proxyTarget = process.env.VITE_PROXY_TARGET || 'http://localhost:8080';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      strategies: 'generateSW',
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/cdn\.jsdelivr\.net\/.*/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'cdn-fonts',
              expiration: { maxAgeSeconds: 60 * 60 * 24 * 365 },
            },
          },
          {
            urlPattern: /\.(mp3|wav|ogg|m4a)$/,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'audio-cache',
              expiration: { maxEntries: 100, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
          {
            urlPattern: /\.(pdf)$/,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'pdf-cache',
              expiration: { maxEntries: 50, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
          {
            urlPattern: /^\/api\/vocabulary/,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'api-vocabulary',
              expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 },
            },
          },
        ],
        navigateFallback: 'index.html',
        navigateFallbackDenylist: [/^\/api/, /^\/offline\.html$/, /^\/assets\//],
      },
      manifest: false,
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
    dedupe: ['react', 'react-dom'],
  },
  optimizeDeps: {
    include: ['gsap', 'gsap/ScrollTrigger', 'lenis'],
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': { target: proxyTarget, changeOrigin: true, ws: true },
      // 直连 Plus/AuthCompat 根路径（VITE_API_BASE_URL 为空路径或同源时）
      '/captchaImage': { target: proxyTarget, changeOrigin: true },
      // POST /login 走后端；GET /login、/login/wechat/callback 必须给 SPA（微信扫码整页跳回）
      '/login': {
        target: proxyTarget,
        changeOrigin: true,
        bypass(req) {
          if (req.method === 'GET' || req.method === 'HEAD') {
            return req.url;
          }
        },
      },
      '/getInfo': { target: proxyTarget, changeOrigin: true },
      '/getRouters': { target: proxyTarget, changeOrigin: true },
      '/logout': { target: proxyTarget, changeOrigin: true },
      '/auth': { target: proxyTarget, changeOrigin: true },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
    rollupOptions: {
      output: {
        manualChunks: {
          ui: ['@qhxh/ui'],
          pdf: ['react-pdf', 'pdfjs-dist'],
          audio: ['howler'],
          charts: ['recharts'],
          editor: ['@tiptap/react', '@tiptap/starter-kit'],
        },
      },
    },
  },
});
