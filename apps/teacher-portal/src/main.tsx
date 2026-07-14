import React from 'react';
import ReactDOM from 'react-dom/client';
import { configureApiAuth } from '@qhxh/auth';
import { App } from './App';
import '@qhxh/ui/styles';

configureApiAuth();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
