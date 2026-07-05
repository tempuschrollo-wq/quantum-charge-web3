/** User-friendly message for Solana JSON-RPC failures */
export function formatSolanaRpcError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  if (
    msg.includes('403') ||
    msg.includes('Access forbidden') ||
    msg.includes('429') ||
    msg.includes('rate limit') ||
    msg.includes('All Solana RPC endpoints failed')
  ) {
    return 'Solana network is busy. Wait a few seconds and try again.';
  }
  if (msg.includes('failed to get info about account')) {
    return 'Could not read your on-chain token balance. Check that Phantom is on mainnet.';
  }
  return msg.length > 200 ? `${msg.slice(0, 200)}…` : msg;
}
