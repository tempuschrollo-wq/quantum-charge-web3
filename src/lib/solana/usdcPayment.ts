import {
  createAssociatedTokenAccountIdempotentInstruction,
  createTransferInstruction,
  getAssociatedTokenAddressSync,
} from '@solana/spl-token';
import type { Connection, PublicKey, TransactionSignature } from '@solana/web3.js';
import { Transaction } from '@solana/web3.js';
import type { WalletAdapterProps } from '@solana/wallet-adapter-base';
import { getMerchantWallet, getUsdcMint, PREMIUM_HERO_USDC, USDC_DECIMALS } from '@/lib/solana/config';

export function usdcToBaseUnits(amountUsdc: number): bigint {
  return BigInt(Math.round(amountUsdc * 10 ** USDC_DECIMALS));
}

export function baseUnitsToUsdc(amount: bigint): number {
  return Number(amount) / 10 ** USDC_DECIMALS;
}

export async function fetchUsdcBalance(
  connection: Connection,
  owner: PublicKey,
): Promise<number> {
  const mint = getUsdcMint();
  const ata = getAssociatedTokenAddressSync(mint, owner);
  const account = await connection.getTokenAccountBalance(ata).catch(() => null);
  if (!account) return 0;
  return Number(account.value.uiAmount ?? 0);
}

export type SendUsdcPaymentParams = {
  connection: Connection;
  payer: PublicKey;
  sendTransaction: WalletAdapterProps['sendTransaction'];
  amountUsdc?: number;
  merchantWallet?: PublicKey;
};

export async function sendUsdcPayment({
  connection,
  payer,
  sendTransaction,
  amountUsdc = PREMIUM_HERO_USDC,
  merchantWallet = getMerchantWallet() ?? undefined,
}: SendUsdcPaymentParams): Promise<TransactionSignature> {
  if (!merchantWallet) {
    throw new Error('Merchant wallet is not configured (VITE_MERCHANT_WALLET_ADDRESS).');
  }

  const mint = getUsdcMint();
  const amount = usdcToBaseUnits(amountUsdc);
  const fromAta = getAssociatedTokenAddressSync(mint, payer);
  const toAta = getAssociatedTokenAddressSync(mint, merchantWallet);

  const fromAccount = await connection.getAccountInfo(fromAta);
  if (!fromAccount) {
    throw new Error('No USDC in your wallet. Add USDC before purchasing a premium hero.');
  }

  const balance = await connection.getTokenAccountBalance(fromAta);
  const available = BigInt(balance.value.amount);
  if (available < amount) {
    throw new Error(`Need ${amountUsdc} USDC. Balance: ${balance.value.uiAmountString ?? '0'}.`);
  }

  const tx = new Transaction();

  const toAccount = await connection.getAccountInfo(toAta);
  if (!toAccount) {
    tx.add(
      createAssociatedTokenAccountIdempotentInstruction(payer, toAta, merchantWallet, mint),
    );
  }

  tx.add(createTransferInstruction(fromAta, toAta, payer, amount));

  const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash();
  tx.recentBlockhash = blockhash;
  tx.feePayer = payer;

  const signature = await sendTransaction(tx, connection);
  await connection.confirmTransaction({ signature, blockhash, lastValidBlockHeight }, 'confirmed');

  return signature;
}
