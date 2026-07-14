# 15 - PWA 离线缓存与性能优化

## 目标

为用户端实现 PWA：配置 manifest、Service Worker、离线缓存策略、路由懒加载、依赖拆包、图片/音频优化，并通过 Lighthouse PWA audit。

## 前置依赖

- 已完成 `07-M1-三端登录与基础骨架.md`。
- 已完成 `09-M2-用户端首页与数据展示.md`。
- 用户端 Vite 配置已可正常构建。

## 输出产物清单

```text
apps/user-portal/
├── public/
│   ├── manifest.json
│   ├── icon-192x192.png
│   ├── icon-512x512.png
│   └── offline.html
├── index.html
├── vite.config.ts
└── src/
    └── sw.ts
```

## 关键约束

- 使用 `vite-plugin-pwa` + Workbox。
- 静态资源 CacheFirst，长期缓存。
- 音频/PDF 片段 StaleWhileRevalidate，按 URL 缓存。
- API 请求 NetworkFirst，仅缓存可离线使用的学习资料元数据。
- 提供离线 fallback 页面；音频播放器检测离线状态并提示。
- `Vite manualChunks` 将 `@qhxh/ui`、vendor、PDF/音频/图表等重依赖拆包。

## 实现步骤

### 1. 安装依赖

```bash
cd apps/user-portal
pnpm add -D vite-plugin-pwa workbox-window
```

### 2. PWA Manifest

`apps/user-portal/public/manifest.json`：

```json
{
  "name": "启汇曦和",
  "short_name": "启汇曦和",
  "description": "IELTS / A-Level 智能学习平台",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#ffffff",
  "theme_color": "#171717",
  "orientation": "portrait",
  "icons": [
    { "src": "/icon-192x192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/icon-512x512.png", "sizes": "512x512", "type": "image/png" }
  ]
}
```

### 3. index.html 更新

```html
<link rel="manifest" href="/manifest.json" />
<meta name="theme-color" content="#171717" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-status-bar-style" content="default" />
```

### 4. Vite 配置

`apps/user-portal/vite.config.ts`：

```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import path from 'node:path';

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
            options: { cacheName: 'cdn-fonts', expiration: { maxAgeSeconds: 60 * 60 * 24 * 365 } },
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
        navigateFallback: '/offline.html',
        navigateFallbackDenylist: [/^\/api/],
      },
      manifest: false, // 使用 public/manifest.json
    }),
  ],
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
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
```

### 5. 离线 Fallback

`apps/user-portal/public/offline.html`：

```html
<!DOCTYPE html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>离线模式 - 启汇曦和</title>
  </head>
  <body class="bg-background-100 text-gray-1000">
    <div class="flex min-h-screen flex-col items-center justify-center p-4 text-center">
      <h1 class="text-heading-32">当前处于离线状态</h1>
      <p class="text-copy-14 text-secondary mt-4">
        已缓存的学习资料仍可继续使用，请检查网络后刷新。
      </p>
      <button
        onclick="location.reload()"
        class="bg-primary text-background-100 mt-6 rounded-sm px-4 py-2"
      >
        重新加载
      </button>
    </div>
  </body>
</html>
```

### 6. 网络状态 Hook

`apps/user-portal/src/hooks/useNetworkStatus.ts`：

```ts
import { useState, useEffect } from 'react';

export function useNetworkStatus() {
  const [online, setOnline] = useState(navigator.onLine);

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  return online;
}
```

在音频播放器中使用：离线时提示用户。

### 7. 路由懒加载

所有页面组件已使用 `React.lazy` + `Suspense fallback={<Thinking />}`（已在 07 中实现）。

## 验收标准

1. 用户端 build 后 `dist` 中包含 `manifest.json` 和 `sw.js`。
2. Lighthouse PWA audit 得分 ≥ 90。
3. 断网后访问已缓存页面可正常加载（显示离线 fallback 或缓存内容）。
4. 音频/PDF 资源被正确缓存，二次加载走缓存。
5. `manualChunks` 拆包后，首屏 JS 体积显著下降。
6. 网络状态变化时 UI 有相应提示。
7. `pnpm build` 在 user-portal 成功。

## 关联文档

- `00-全局约定与前置说明.md`
- `07-M1-三端登录与基础骨架.md`
- `09-M2-用户端首页与数据展示.md`
- `10-M3-雅思练习模块.md`
