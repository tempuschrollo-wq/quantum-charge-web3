import '@/polyfills';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { SolanaProvider } from '@/lib/solana';
import { Root } from '@/Root';
import '@/styles/index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SolanaProvider>
      <Root />
    </SolanaProvider>
  </StrictMode>,
);
