import React from 'react';
import ReactDOM from 'react-dom/client';
import { configureApiAuth } from '@qhxh/auth';
import { App } from './App';
import '@qhxh/ui/styles';

configureApiAuth();

async function enableMocking() {
  if (import.meta.env.MODE !== 'development') return;
  // 联调真实后端时不要拦截 /api；仅 demo / 显式 mock 回退才开 MSW
  const useDemo = import.meta.env.VITE_USE_DEMO_AUTH === 'true';
  const mockFallback = import.meta.env.VITE_IELTS_MOCK_FALLBACK === 'true';
  const forceMsw = import.meta.env.VITE_ENABLE_MSW === 'true';
  if (!useDemo && !mockFallback && !forceMsw) return;
  try {
    const { worker } = await import('./mocks/browser');
    await worker.start({
      onUnhandledRequest: 'bypass',
      serviceWorker: { url: '/mockServiceWorker.js' },
    });
  } catch (error) {
    // MSW 未初始化时不应阻塞页面渲染
    console.warn('[msw] mock worker failed to start, continue without mocks', error);
  }
}

enableMocking().finally(() => {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
});
