import { getQucMint } from '@/lib/solana/config';

/** Fallback when Jupiter is unreachable: 1 QUC = $0.01 */
export const QUC_USD_FALLBACK = 0.01;

const CACHE_MS = 5 * 60 * 1000;

let cachedPrice: number | null = null;
let cachedAt = 0;

export function qucAmountForUsd(usd: number, qucUsdPrice: number): number {
  const price = qucUsdPrice > 0 ? qucUsdPrice : QUC_USD_FALLBACK;
  return Math.max(1, Math.ceil(usd / price));
}

export function usdValueOfQuc(qucAmount: number, qucUsdPrice: number): number {
  const price = qucUsdPrice > 0 ? qucUsdPrice : QUC_USD_FALLBACK;
  return qucAmount * price;
}

export async function fetchQucUsdPrice(): Promise<number> {
  if (cachedPrice !== null && Date.now() - cachedAt < CACHE_MS) {
    return cachedPrice;
  }

  try {
    let mint: string;
    try {
      mint = getQucMint().toBase58();
    } catch {
      return cachedPrice ?? QUC_USD_FALLBACK;
    }
    const res = await fetch(`https://api.jup.ag/price/v2?ids=${mint}`);
    if (!res.ok) throw new Error(`Jupiter ${res.status}`);

    const json = (await res.json()) as {
      data?: Record<string, { price?: number }>;
    };
    const price = json.data?.[mint]?.price;
    if (typeof price === 'number' && price > 0) {
      cachedPrice = price;
      cachedAt = Date.now();
      return price;
    }
  } catch (err) {
    console.warn('[qucPrice] Jupiter fetch failed, using fallback:', err);
  }

  return cachedPrice ?? QUC_USD_FALLBACK;
}
