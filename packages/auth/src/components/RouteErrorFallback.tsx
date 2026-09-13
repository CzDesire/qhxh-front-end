import { useEffect } from 'react';
import { isRouteErrorResponse, useRouteError } from 'react-router-dom';
import { chunkErrorMessage, isChunkLoadError, reloadOnceOnStaleChunk } from '@qhxh/utils';

/**
 * Root errorElement for the three portals. Stale Vite chunks auto-reload
 * once; anything else shows a refresh action instead of React Router's
 * "Unexpected Application Error!" screen.
 */
export function RouteErrorFallback() {
  const error = useRouteError();
  const chunkError = isChunkLoadError(error);

  useEffect(() => {
    if (chunkError) reloadOnceOnStaleChunk(error);
  }, [chunkError, error]);

  const title = chunkError ? '应用已更新' : '页面出了点问题';
  const description = chunkError
    ? '正在加载最新版本，请稍候。若没有自动刷新，请手动刷新页面。'
    : isRouteErrorResponse(error)
      ? `${error.status} ${error.statusText}`
      : chunkErrorMessage(error);

  return (
    <div
      role="alert"
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
        padding: 24,
        fontFamily: 'system-ui, sans-serif',
        textAlign: 'center',
        color: '#171717',
      }}
    >
      <h1 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>{title}</h1>
      <p style={{ margin: 0, maxWidth: 420, color: '#737373', fontSize: 14, lineHeight: 1.6 }}>
        {description}
      </p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        style={{
          marginTop: 8,
          padding: '8px 16px',
          borderRadius: 8,
          border: '1px solid #e5e5e5',
          background: '#171717',
          color: '#fafafa',
          fontSize: 14,
          cursor: 'pointer',
        }}
      >
        刷新页面
      </button>
    </div>
  );
}
