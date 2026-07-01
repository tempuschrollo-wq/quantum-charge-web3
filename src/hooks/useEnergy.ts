import { useCallback, useEffect, useState } from 'react';
import { fetchEnergyStatus } from '@/lib/api/energy';
import { isSupabaseConfigured } from '@/lib/supabase';
import { usePlayerStore } from '@/stores/playerStore';
import type { EnergyStatus } from '@/types/energy';
import { buildDemoEnergyStatus } from '@/utils/energy';
import { getPlayerMaxEnergy } from '@/utils/playerEnergy';

const POLL_INTERVAL_MS = 3000;

export function useEnergy(externalStatus?: EnergyStatus | null) {
  const player = usePlayerStore((s) => s.player);
  const isOfflineMode = usePlayerStore((s) => s.isOfflineMode);
  const demoCooldownUntil = usePlayerStore((s) => s.demoCooldownUntil);

  const [status, setStatus] = useState<EnergyStatus | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!player) {
      setStatus(null);
      return;
    }

    if (externalStatus) {
      setStatus(externalStatus);
      return;
    }

    if (isOfflineMode || !isSupabaseConfigured) {
      setStatus(
        buildDemoEnergyStatus(
          player.energy,
          player.expEnergyBuffer,
          demoCooldownUntil,
          getPlayerMaxEnergy(player),
        ),
      );
      return;
    }

    const data = await fetchEnergyStatus(player.id);
    if (data) setStatus(data);
  }, [player, isOfflineMode, demoCooldownUntil, externalStatus]);

  useEffect(() => {
    setIsLoading(true);
    refresh().finally(() => setIsLoading(false));
  }, [player?.id, player?.energy, player?.expEnergyBuffer, player?.battlePassOwned, demoCooldownUntil, externalStatus]);

  useEffect(() => {
    if (!status?.onCooldown) return;
    const id = setInterval(refresh, POLL_INTERVAL_MS);
    return () => clearInterval(id);
  }, [status?.onCooldown, refresh]);

  return {
    energyStatus: status,
    isLoading,
    reload: refresh,
    canEnterDungeon: status?.canEnterDungeon ?? false,
    hasEnoughEnergy: status?.hasEnoughEnergy ?? false,
    onCooldown: status?.onCooldown ?? false,
  };
}
