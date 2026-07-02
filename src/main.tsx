import '@/polyfills';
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
