import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { useEffect, useState } from 'react';
import { PREMIUM_HERO_USDC_COST } from '@/lib/characters/heroSkins';
import { isPaymentsLive } from '@/lib/solana/config';

export function useUsdcBalance() {
  const { connection } = useConnection();
  const { publicKey } = useWallet();
  const paymentsLive = isPaymentsLive();
  const [balance, setBalance] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!publicKey || !paymentsLive) {
      setBalance(0);
      return;
    }

    let cancelled = false;
    setIsLoading(true);

    import('@/lib/solana/usdcPayment')
      .then(({ fetchUsdcBalance }) => fetchUsdcBalance(connection, publicKey))
      .then((amount) => {
        if (!cancelled) setBalance(amount);
      })
      .catch(() => {
        if (!cancelled) setBalance(0);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [connection, publicKey, paymentsLive]);

  return {
    usdcBalance: balance,
    isLoadingBalance: isLoading,
    canAffordPremium: !paymentsLive || balance >= PREMIUM_HERO_USDC_COST,
    walletConnected: publicKey !== null,
    walletAddress: publicKey?.toBase58() ?? null,
  };
}
