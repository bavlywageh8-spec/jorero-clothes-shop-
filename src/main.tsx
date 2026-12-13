import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { getApiBase } from './lib/apiConfig.ts';

// When the storefront is hosted on static hosting (for example GitHub Pages) the jorero
// server runs somewhere else. Put its address in public/config.js (or set VITE_API_URL)
// and every "/api/..." request is sent to that server instead.
const apiBase = getApiBase();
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
