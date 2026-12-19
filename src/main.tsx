import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from '@/app/App';
import '@/styles/index.css';

const CHUNK_RELOAD_KEY = 'dockerlearn-chunk-reloaded';

function attemptSingleChunkReload() {
  if (typeof window === 'undefined') return;
  try {
    if (sessionStorage.getItem(CHUNK_RELOAD_KEY) === '1') {
      return;
    }
    sessionStorage.setItem(CHUNK_RELOAD_KEY, '1');
  } catch {
    // Proceed even if storage is unavailable
  }
  window.location.reload();
}

// Recover cleanly when a stale tab hits an evicted Vite chunk hash after deploy
window.addEventListener('vite:preloadError', () => {
  attemptSingleChunkReload();
});

window.addEventListener('unhandledrejection', (event) => {
  const reason = event.reason;
  const msg = reason instanceof Error ? reason.message : String(reason ?? '');
  if (
    /Failed to fetch dynamically imported module|Importing a module script failed|Loading chunk/i.test(
      msg
    )
  ) {
    attemptSingleChunkReload();
  }
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
