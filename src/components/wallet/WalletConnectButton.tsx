import { useWallet } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import {
  getPhantomBrowseUrl,
  isMobileDevice,
  isPhantomInjected,
} from '@/lib/wallet/mobile';

export function WalletConnectButton() {
  const { connected } = useWallet();
  const mobile = isMobileDevice();
  const phantomReady = isPhantomInjected();

  if (mobile && !phantomReady && !connected) {
    return (
      <div className="wallet-connect-mobile">
        <a
          href={getPhantomBrowseUrl()}
          className="wallet-adapter-button wallet-connect-mobile__phantom"
          rel="noopener noreferrer"
        >
          Open in Phantom
        </a>
        <WalletMultiButton className="wallet-connect-mobile__fallback" />
        <p className="wallet-connect-mobile__hint">
          On mobile, tap &quot;Open in Phantom&quot; then connect inside Phantom&apos;s in-app browser.
        </p>
      </div>
    );
  }

  return <WalletMultiButton />;
}
