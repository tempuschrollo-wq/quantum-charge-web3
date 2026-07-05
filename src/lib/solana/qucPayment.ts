import {
  createAssociatedTokenAccountIdempotentInstruction,
  createTransferInstruction,
  getAssociatedTokenAddressSync,
  TOKEN_2022_PROGRAM_ID,
  TOKEN_PROGRAM_ID,
} from '@solana/spl-token';
import type { Connection, PublicKey, TransactionSignature } from '@solana/web3.js';
import { Transaction } from '@solana/web3.js';
import type { WalletAdapterProps } from '@solana/wallet-adapter-base';
import {
  getQucDecimals,
  getQucMint,
  getTreasuryWallet,
  isQucOnchainLive,
} from '@/lib/solana/config';

export function qucToBaseUnits(amountQuc: number): bigint {
  const decimals = getQucDecimals();
  return BigInt(Math.round(amountQuc * 10 ** decimals));
}

export function baseUnitsToQuc(amount: bigint): number {
  const decimals = getQucDecimals();
  return Number(amount) / 10 ** decimals;
}

export async function fetchQucBalance(
  connection: Connection,
  owner: PublicKey,
): Promise<number> {
  if (!isQucOnchainLive()) return 0;

  const mint = getQucMint();
  const mintStr = mint.toBase58();

  // Pump.fun $QUC uses Token-2022 — some RPCs miss balances when only filtering by mint.
  for (const programId of [TOKEN_2022_PROGRAM_ID, TOKEN_PROGRAM_ID]) {
    try {
      const accounts = await connection.getParsedTokenAccountsByOwner(owner, { programId });
      let total = 0;
      for (const { account } of accounts.value) {
        const parsed = account.data as {
          parsed?: { info?: { mint?: string; tokenAmount?: { uiAmount?: number | null } } };
        };
        if (parsed.parsed?.info?.mint !== mintStr) continue;
        const ui = parsed.parsed?.info?.tokenAmount?.uiAmount;
        if (typeof ui === 'number' && ui > 0) total += ui;
      }
      if (total > 0) return total;
    } catch {
      // try next program / ATA fallback
    }
  }

  const ata = getAssociatedTokenAddressSync(mint, owner, false, TOKEN_2022_PROGRAM_ID);
  const account = await connection.getTokenAccountBalance(ata).catch(() => null);
  if (!account) return 0;
  return Number(account.value.uiAmount ?? 0);
}

export type SendQucDepositParams = {
  connection: Connection;
  payer: PublicKey;
  sendTransaction: WalletAdapterProps['sendTransaction'];
  amountQuc: number;
  treasuryWallet?: PublicKey;
};

export async function sendQucDeposit({
  connection,
  payer,
  sendTransaction,
  amountQuc,
  treasuryWallet = getTreasuryWallet() ?? undefined,
}: SendQucDepositParams): Promise<TransactionSignature> {
  if (!treasuryWallet) {
    throw new Error('Treasury wallet is not configured (VITE_GAME_TREASURY_WALLET).');
  }

  const mint = getQucMint();
  const amount = qucToBaseUnits(amountQuc);
  if (amount <= 0n) {
    throw new Error('Deposit amount must be greater than zero.');
  }

  const fromAta = getAssociatedTokenAddressSync(mint, payer, false, TOKEN_2022_PROGRAM_ID);
  const toAta = getAssociatedTokenAddressSync(mint, treasuryWallet, false, TOKEN_2022_PROGRAM_ID);

  const fromAccount = await connection.getAccountInfo(fromAta);
  if (!fromAccount) {
    throw new Error('No $QUC token account in your wallet. Add QUC first.');
  }

  const balance = await connection.getTokenAccountBalance(fromAta);
  const available = BigInt(balance.value.amount);
  if (available < amount) {
    throw new Error(
      `Insufficient $QUC. Need ${amountQuc}, have ${balance.value.uiAmountString ?? '0'}.`,
    );
  }

  const tx = new Transaction();

  const toAccount = await connection.getAccountInfo(toAta);
  if (!toAccount) {
    tx.add(
      createAssociatedTokenAccountIdempotentInstruction(
        payer,
        toAta,
        treasuryWallet,
        mint,
        TOKEN_2022_PROGRAM_ID,
      ),
    );
  }

  tx.add(
    createTransferInstruction(
      fromAta,
      toAta,
      payer,
      amount,
      [],
      TOKEN_2022_PROGRAM_ID,
    ),
  );

  const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash();
  tx.recentBlockhash = blockhash;
  tx.feePayer = payer;

  const signature = await sendTransaction(tx, connection);
  await connection.confirmTransaction({ signature, blockhash, lastValidBlockHeight }, 'confirmed');

  return signature;
}

export interface VerifiedQucTransfer {
  signature: string;
  payerWallet: string;
  qucAmount: number;
}

/** Parse confirmed SPL transfer to treasury (client-side check before RPC credit). */
export async function verifyQucDepositTransaction(
  connection: Connection,
  signature: string,
  treasuryWallet: PublicKey = getTreasuryWallet()!,
): Promise<VerifiedQucTransfer> {
  const mint = getQucMint();
  const treasuryAta = getAssociatedTokenAddressSync(
    mint,
    treasuryWallet,
    false,
    TOKEN_2022_PROGRAM_ID,
  ).toBase58();

  const tx = await connection.getParsedTransaction(signature, {
    maxSupportedTransactionVersion: 0,
    commitment: 'confirmed',
  });

  if (!tx?.meta || tx.meta.err) {
    throw new Error('Transaction not confirmed or failed.');
  }

  let payerWallet: string | null = null;
  let received = 0;

  for (const inner of tx.meta.innerInstructions ?? []) {
    for (const ix of inner.instructions) {
      if (!('parsed' in ix)) continue;
      const parsed = ix.parsed as {
        type?: string;
        info?: {
          authority?: string;
          source?: string;
          destination?: string;
          amount?: string;
          tokenAmount?: { amount?: string };
        };
      };
      if (parsed.type !== 'transfer' && parsed.type !== 'transferChecked') continue;
      const info = parsed.info;
      if (!info?.destination || info.destination !== treasuryAta) continue;
      const raw = info.tokenAmount?.amount ?? info.amount;
      if (!raw) continue;
      received = baseUnitsToQuc(BigInt(raw));
      payerWallet = info.authority ?? payerWallet;
    }
  }

  const topLevel = tx.transaction.message.accountKeys[0]?.pubkey?.toBase58();
  if (!payerWallet && topLevel) payerWallet = topLevel;

  if (received <= 0) {
    throw new Error('No $QUC transfer to treasury found in this transaction.');
  }

  return {
    signature,
    payerWallet: payerWallet ?? '',
    qucAmount: received,
  };
}
