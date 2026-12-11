import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// When the storefront is hosted on static hosting (for example GitHub Pages) the jorero
// server runs somewhere else. Set VITE_API_URL (for example https://jorero-api.onrender.com)
// at build time and every "/api/..." request is sent to that server instead.
const apiBase = (import.meta.env.VITE_API_URL as string | undefined)?.trim().replace(/\/+$/, '');
if (apiBase) {
  const originalFetch = window.fetch.bind(window);
  window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    if (typeof input === 'string' && input.startsWith('/api/')) {
      return originalFetch(apiBase + input, init);
    }
    return originalFetch(input, init);
  };
}

createRoot(document.getElementById('root')!).render(<App />);
