import React from 'react';
import ReactDOM from 'react-dom/client';
import { configureApiAuth } from '@qhxh/auth';
import { GeistThemeProvider } from '@qhxh/ui';
import { App } from './App';
import '@qhxh/ui/styles';

configureApiAuth();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <GeistThemeProvider>
      <App />
    </GeistThemeProvider>
  </React.StrictMode>,
);
