import { useEffect, useState } from 'react';
import { isPhantomInjected } from '@/lib/wallet/mobile';

const PHANTOM_INIT_EVENT = 'phantom#initialized';

/** True when Phantom injects window.solana (in-app browser or extension). */
export function usePhantomReady(): boolean {
  const [ready, setReady] = useState(() => isPhantomInjected());

  useEffect(() => {
    if (ready) return;

    const sync = () => {
      if (isPhantomInjected()) setReady(true);
    };

    sync();
    window.addEventListener(PHANTOM_INIT_EVENT, sync);
    const interval = window.setInterval(sync, 250);
    const timeout = window.setTimeout(() => window.clearInterval(interval), 4000);

    return () => {
      window.removeEventListener(PHANTOM_INIT_EVENT, sync);
      window.clearInterval(interval);
      window.clearTimeout(timeout);
    };
  }, [ready]);

  return ready;
}
