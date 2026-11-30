import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(<App />);

// Register service worker (production / secure context only)
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const isLocal =
      location.hostname === 'localhost' ||
      location.hostname === '127.0.0.1' ||
      location.hostname.endsWith('.local');

    if (location.protocol === 'https:' || isLocal) {
      navigator.serviceWorker
        .register('/sw.js')
        .then((reg) => {
          console.log('[PWA] Service worker registered', reg.scope);
        })
        .catch((err) => {
          console.warn('[PWA] SW registration failed', err);
        });
    }
  });
}
