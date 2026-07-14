import React from 'react';
import ReactDOM from 'react-dom/client';
import { configureApiAuth } from '@qhxh/auth';
import { App } from './App';
import '@qhxh/ui/styles';

configureApiAuth();

async function enableMocking() {
  if (import.meta.env.MODE !== 'development') return;
  const { worker } = await import('./mocks/browser');
  return worker.start();
}

enableMocking().then(() => {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
});
