import { useCallback, useEffect, useRef, useState } from 'react';
import { PixelButton } from '@/components/ui/PixelButton';
import {
  SPD_MESSAGE_TARGET,
  buildSpdIframeSrc,
  isSpdInboundMessage,
  type SpdInitPayload,
  type SpdRunEndPayload,
} from '@/lib/spd/messages';
import type { Player } from '@/types';
import type { PlayerGears } from '@/types';
import {
  gateTargetDepth,
  isPremiumUnlockedForArchetype,
  resolvePremiumSkinId,
  spdClassForArchetype,
} from '@/lib/spd/heroBridge';
import { computeSpdPowerBonuses } from '@/lib/spd/powerSync';

interface SpdDungeonEmbedProps {
  player: Player;
  gears: PlayerGears;
  dungeonLevel: number;
  sessionId?: string;
  usePremiumHero?: boolean;
  onRunUpdate: (payload: { kills: number; gold: number; exp: number; depth: number }) => void;
  onComplete: (payload: SpdRunEndPayload) => void;
  onDeath: (payload: SpdRunEndPayload) => void;
  onAbandon: () => void;
}

export function SpdDungeonEmbed({
  player,
  gears,
  dungeonLevel,
  sessionId,
  usePremiumHero = false,
  onRunUpdate,
  onComplete,
  onDeath,
  onAbandon,
}: SpdDungeonEmbedProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [iframeReady, setIframeReady] = useState(false);
  const [bundleMissing, setBundleMissing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const iframeSrc = buildSpdIframeSrc(dungeonLevel);
  const targetDepth = gateTargetDepth(dungeonLevel);

  useEffect(() => {
    let cancelled = false;
    fetch(iframeSrc, { method: 'HEAD' })
      .then((res) => {
        if (!cancelled && !res.ok) setBundleMissing(true);
      })
      .catch(() => {
        if (!cancelled) setBundleMissing(true);
      });
    return () => {
      cancelled = true;
    };
  }, [iframeSrc]);

  const buildInitPayload = useCallback((): SpdInitPayload | null => {
    if (!player.archetype) return null;
    const archetype = player.archetype;
    const owned = player.ownedPremiumSkins ?? [];
    const premiumUnlocked = isPremiumUnlockedForArchetype(archetype, owned);
    const premiumSkinId = resolvePremiumSkinId(archetype, owned);
    const usePremium = usePremiumHero && premiumUnlocked;
    const power = computeSpdPowerBonuses({
      archetype,
      baseStats: player.baseStats,
      heroSkinId: usePremium ? premiumSkinId : player.heroSkinId,
      gears,
      foodBuff: player.activeFoodBuff,
      usePremium,
    });

    return {
      sessionId,
      dungeonLevel,
      targetDepth,
      archetype,
      spdClass: spdClassForArchetype(archetype),
      ownedPremiumSkins: owned,
      premiumUnlocked,
      premiumSkinId,
      heroSkinId: player.heroSkinId,
      usePremium,
      power,
    };
  }, [player, gears, sessionId, dungeonLevel, targetDepth, usePremiumHero]);

  const postInit = useCallback(() => {
    const frame = iframeRef.current?.contentWindow;
    const payload = buildInitPayload();
    if (!frame || !payload) return;
    frame.postMessage({ target: SPD_MESSAGE_TARGET, type: 'init', payload }, '*');
  }, [buildInitPayload]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (!isSpdInboundMessage(event.data)) return;

      if (event.data.type === 'ready') {
        setIframeReady(true);
        postInit();
        return;
      }

      if (event.data.type === 'stats') {
        const { kills, gold, depth } = event.data.payload;
        onRunUpdate({ kills, gold, exp: kills * 3, depth });
        return;
      }

      if (event.data.type === 'run-end') {
        const payload = event.data.payload;
        onRunUpdate({
          kills: payload.kills,
          gold: payload.gold,
          exp: payload.kills * 3,
          depth: payload.depth,
        });
        if (payload.cleared) onComplete(payload);
        else onDeath(payload);
      }
    };

    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [onComplete, onDeath, onRunUpdate, postInit]);

  useEffect(() => {
    if (iframeReady) postInit();
  }, [iframeReady, postInit]);

  if (bundleMissing) {
    return (
      <div className="spd-embed spd-embed--missing raven-panel">
        <h3 className="spd-embed__title">Dungeon bundle belum di-build</h3>
        <p className="spd-embed__copy">
          Game asli Shattered Pixel Dungeon (TeaVM) perlu di-compile sekali. Butuh JDK 17+.
        </p>
        <pre className="spd-embed__cmd">npm run build:spd</pre>
        <p className="spd-embed__copy">
          Output akan disalin ke <code>public/spd/</code>. Lihat{' '}
          <code>docs/SPD_ADAPTATION.md</code> untuk lisensi GPL dan detail build.
        </p>
        <PixelButton variant="default" onClick={onAbandon}>
          ← Kembali ke Gate Lobby
        </PixelButton>
      </div>
    );
  }

  return (
    <div className="spd-embed">
      <div className="spd-embed__chrome">
        <div className="spd-embed__brand">
          <span className="spd-embed__brand-main">Quantum Charge</span>
        </div>
        <div className="spd-embed__status">
          {iframeReady ? (
            <span className="spd-embed__live">● LIVE</span>
          ) : (
            <span className="spd-embed__loading">Loading dungeon…</span>
          )}
        </div>
      </div>

      {loadError && <p className="spd-embed__error">{loadError}</p>}

      <iframe
        ref={iframeRef}
        className="spd-embed__frame"
        title="Quantum Charge Dungeon"
        src={iframeSrc}
        allow="autoplay; fullscreen"
        onError={() => setLoadError('Gagal memuat dungeon web bundle.')}
      />
    </div>
  );
}
