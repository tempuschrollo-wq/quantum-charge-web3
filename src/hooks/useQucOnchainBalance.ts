import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { useCallback, useEffect, useState } from 'react';
import { getQucMint, isQucOnchainLive } from '@/lib/solana/config';

export function useQucOnchainBalance() {
  const { connection } = useConnection();
  const { publicKey } = useWallet();
  const onchainLive = isQucOnchainLive();
  const [balance, setBalance] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!publicKey || !onchainLive) {
      setBalance(0);
      return 0;
    }
    setIsLoading(true);
    try {
      const { fetchQucBalance } = await import('@/lib/solana/qucPayment');
      const amount = await fetchQucBalance(connection, publicKey);
      setBalance(amount);
      return amount;
    } catch {
      setBalance(0);
      return 0;
    } finally {
      setIsLoading(false);
    }
  }, [connection, publicKey, onchainLive]);

  useEffect(() => {
    refresh();
    const id = window.setInterval(refresh, 30_000);
    return () => window.clearInterval(id);
  }, [refresh]);

  return {
    onchainQucBalance: balance,
    isLoadingOnchain: isLoading,
    refreshOnchainBalance: refresh,
    onchainLive,
    qucMint: onchainLive ? getQucMint().toBase58() : null,
    walletAddress: publicKey?.toBase58() ?? null,
  };
}
