import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { useCallback, useState } from 'react';
import { confirmQucDeposit, requestQucWithdraw } from '@/lib/api/qucTreasury';
import { isQucOnchainLive } from '@/lib/solana/config';
import {
  sendQucDeposit,
  verifyQucDepositTransaction,
} from '@/lib/solana/qucPayment';
import { isSupabaseConfigured } from '@/lib/supabase';
import { usePlayerStore } from '@/stores/playerStore';
import { useQucPrice } from '@/hooks/useQucPrice';
import { formatQuc } from '@/utils/gear';
import { getMinWithdrawQuc } from '@/utils/upgrade';
import { formatSolanaRpcError } from '@/lib/solana/rpcErrors';

export function useQucTreasury() {
  const { connection } = useConnection();
  const { publicKey, sendTransaction } = useWallet();
  const player = usePlayerStore((s) => s.player);
  const applyPlayerUpdate = usePlayerStore((s) => s.applyPlayerUpdate);
  const isOfflineMode = usePlayerStore((s) => s.isOfflineMode);
  const { qucUsdPrice, minWithdrawQuc } = useQucPrice();

  const [isDepositing, setIsDepositing] = useState(false);
  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const deposit = useCallback(
    async (amountQuc: number) => {
      if (!player) return { success: false, message: 'Connect wallet first.' };
      if (!publicKey || !sendTransaction) {
        return { success: false, message: 'Connect Phantom wallet.' };
      }
      if (!isQucOnchainLive()) {
        return { success: false, message: 'QUC treasury not configured.' };
      }
      if (amountQuc <= 0) {
        return { success: false, message: 'Enter a valid amount.' };
      }

      setIsDepositing(true);
      setMessage(null);
      try {
        if (isOfflineMode || !isSupabaseConfigured) {
          applyPlayerUpdate({ qucBalance: player.qucBalance + amountQuc });
          const msg = `+${formatQuc(amountQuc)} $QUC deposited (demo).`;
          setMessage(msg);
          return { success: true, message: msg };
        }

        const wallet = publicKey.toBase58();
        if (wallet.toLowerCase() !== player.walletAddress.toLowerCase()) {
          return {
            success: false,
            message: 'Connected wallet must match your game account.',
          };
        }

        const signature = await sendQucDeposit({
          connection,
          payer: publicKey,
          sendTransaction,
          amountQuc,
        });

        const verified = await verifyQucDepositTransaction(connection, signature);
        const qucWhole = Math.floor(verified.qucAmount);

        const result = await confirmQucDeposit(player.id, wallet, signature, qucWhole);
        if (!result.success) {
          setMessage(result.message);
          return result;
        }

        applyPlayerUpdate({ qucBalance: result.data.newQucBalance });
        const msg = `Deposited ${formatQuc(qucWhole)} $QUC to game balance.`;
        setMessage(msg);
        return { success: true, message: msg };
      } catch (err) {
        const msg = formatSolanaRpcError(err);
        setMessage(msg);
        return { success: false, message: msg };
      } finally {
        setIsDepositing(false);
      }
    },
    [player, publicKey, sendTransaction, connection, isOfflineMode, applyPlayerUpdate],
  );

  const withdraw = useCallback(
    async (amountQuc: number) => {
      if (!player) return { success: false, message: 'Connect wallet first.' };
      const minQuc = getMinWithdrawQuc(qucUsdPrice);

      if (amountQuc < minQuc) {
        return {
          success: false,
          message: `Minimum withdraw is ${formatQuc(minQuc)} $QUC (~$20).`,
        };
      }
      if (player.qucBalance < amountQuc) {
        return { success: false, message: 'Insufficient in-game $QUC.' };
      }

      setIsWithdrawing(true);
      setMessage(null);
      try {
        if (isOfflineMode || !isSupabaseConfigured) {
          applyPlayerUpdate({ qucBalance: player.qucBalance - amountQuc });
          const msg = `Withdraw ${formatQuc(amountQuc)} $QUC queued (demo).`;
          setMessage(msg);
          return { success: true, message: msg };
        }

        const result = await requestQucWithdraw(player.id, amountQuc, qucUsdPrice);
        if (!result.success) {
          setMessage(result.message);
          return result;
        }

        applyPlayerUpdate({ qucBalance: result.data.newQucBalance });
        setMessage(result.data.message);
        return { success: true, message: result.data.message };
      } catch (err) {
        const msg = formatSolanaRpcError(err);
        setMessage(msg);
        return { success: false, message: msg };
      } finally {
        setIsWithdrawing(false);
      }
    },
    [player, qucUsdPrice, isOfflineMode, applyPlayerUpdate],
  );

  const depositAll = useCallback(
    async (onchainBalance: number) => {
      const amount = Math.floor(onchainBalance);
      if (amount <= 0) {
        return {
          success: false,
          message: 'No $QUC in your Phantom wallet. Transfer from Pump.fun first (see guide below).',
        };
      }
      return deposit(amount);
    },
    [deposit],
  );

  return {
    deposit,
    depositAll,
    withdraw,
    isDepositing,
    isWithdrawing,
    message,
    minWithdrawQuc,
    qucUsdPrice,
    onchainLive: isQucOnchainLive(),
  };
}
