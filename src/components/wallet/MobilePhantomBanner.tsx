import { useWallet } from '@solana/wallet-adapter-react';
import { usePhantomReady } from '@/hooks/usePhantomReady';
import { getPhantomBrowseUrl, isMobileDevice } from '@/lib/wallet/mobile';

/** Shown on mobile browsers until the user opens the site inside Phantom. */
export function MobilePhantomBanner() {
  const { connected } = useWallet();
  const mobile = isMobileDevice();
  const phantomReady = usePhantomReady();

  if (!mobile || connected || phantomReady) {
    return null;
  }

  return (
    <div className="mobile-phantom-banner" role="region" aria-label="Mobile wallet setup">
      <div className="mobile-phantom-banner__copy">
        <p className="mobile-phantom-banner__title">Connect on mobile</p>
        <p className="mobile-phantom-banner__text">
          Chrome and Safari cannot connect to Phantom directly. Open Quantum Charge inside the
          Phantom app, then tap <strong>Connect Wallet</strong>.
        </p>
      </div>
      <a
        href={getPhantomBrowseUrl()}
        className="mobile-phantom-banner__cta wallet-adapter-button"
        rel="noopener noreferrer"
      >
        Open in Phantom
      </a>
    </div>
  );
}
