import { useEffect, useState } from 'react';
import { fetchQucUsdPrice, QUC_USD_FALLBACK, qucAmountForUsd } from '@/lib/solana/qucPrice';
import { MIN_WITHDRAW_USD } from '@/utils/upgrade';

export function useQucPrice() {
  const [qucUsdPrice, setQucUsdPrice] = useState(QUC_USD_FALLBACK);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    fetchQucUsdPrice()
      .then((price) => {
        if (!cancelled) setQucUsdPrice(price);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const minWithdrawQuc = qucAmountForUsd(MIN_WITHDRAW_USD, qucUsdPrice);

  return {
    qucUsdPrice,
    isLoading,
    minWithdrawQuc,
    qucAmountForUsd: (usd: number) => qucAmountForUsd(usd, qucUsdPrice),
    refresh: async () => {
      const price = await fetchQucUsdPrice();
      setQucUsdPrice(price);
      return price;
    },
  };
}
