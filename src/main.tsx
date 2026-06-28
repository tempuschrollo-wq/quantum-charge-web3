import { Buffer } from 'buffer';

// @solana/spl-token expects Node's Buffer in the browser (Vite does not provide it).
if (typeof globalThis.Buffer === 'undefined') {
  globalThis.Buffer = Buffer;
}

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { SolanaProvider } from '@/lib/solana';
import { App } from '@/App';
import '@/styles/index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SolanaProvider>
      <App />
    </SolanaProvider>
  </StrictMode>,
);
