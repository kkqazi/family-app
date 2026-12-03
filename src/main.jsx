import '@fontsource-variable/instrument-sans';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { StoreProvider } from './store.jsx';
import { Overlays } from './ui.jsx';
import App from './App.jsx';
import './styles.css';

createRoot(document.getElementById('root')).render(
  <StoreProvider><Overlays><App /></Overlays></StoreProvider>
);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  // Pick up new versions quickly: check on start and every time the app comes back to the screen,
  // and reload once when a new version takes over.
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!reloading && window.__famHadController) { reloading = true; window.location.reload(); } });
  window.__famHadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).then(reg => {
    window.__famSW = reg;
    const check = () => reg.update().catch(() => {});
    document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
    setInterval(check, 30 * 60000);
  }).catch(() => {});
}
