import { useWallet } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { usePhantomReady } from '@/hooks/usePhantomReady';
import { getPhantomBrowseUrl, isMobileDevice } from '@/lib/wallet/mobile';

export function WalletConnectButton() {
  const { connected } = useWallet();
  const mobile = isMobileDevice();
  const phantomReady = usePhantomReady();

  if (connected || phantomReady) {
    return <WalletMultiButton />;
  }

  if (mobile) {
    return (
      <a
        href={getPhantomBrowseUrl()}
        className="wallet-adapter-button wallet-connect-mobile__phantom wallet-connect-mobile__phantom--solo"
        rel="noopener noreferrer"
      >
        Open in Phantom
      </a>
    );
  }

  return <WalletMultiButton />;
}
