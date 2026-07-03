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

const BUNDLE_PROBE_MS = 8000;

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
  const readyRef = useRef(false);
  const [iframeReady, setIframeReady] = useState(false);
  const [bundleMissing, setBundleMissing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const iframeSrc = buildSpdIframeSrc(dungeonLevel);
  const targetDepth = gateTargetDepth(dungeonLevel);

  useEffect(() => {
    readyRef.current = false;
    setIframeReady(false);
    setBundleMissing(false);
    setLoadError(null);

    let cancelled = false;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), BUNDLE_PROBE_MS);

    fetch(iframeSrc, { method: 'GET', signal: controller.signal, cache: 'no-store' })
      .then((res) => {
        if (!cancelled && !res.ok) setBundleMissing(true);
      })
      .catch(() => {
        /* Network abort or dev-server quirks — let iframe try loading anyway */
      })
      .finally(() => window.clearTimeout(timer));

    const readyFallback = window.setTimeout(() => {
      if (!cancelled && !readyRef.current) {
        setLoadError(
          'Dungeon is taking longer than expected. If this persists, run npm run build:spd once.',
        );
      }
    }, 20000);

    return () => {
      cancelled = true;
      controller.abort();
      window.clearTimeout(timer);
      window.clearTimeout(readyFallback);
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
      player,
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
        readyRef.current = true;
        setIframeReady(true);
        setLoadError(null);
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
  }, [iframeReady, postInit, usePremiumHero]);

  const handleIframeLoad = () => {
    postInit();
    window.setTimeout(() => {
      if (!iframeReady) postInit();
    }, 500);
  };

  if (bundleMissing) {
    return (
      <div className="spd-embed spd-embed--missing raven-panel">
        <h3 className="spd-embed__title">Dungeon bundle belum di-build</h3>
        <p className="spd-embed__copy">
          Game asli Shattered Pixel Dungeon (TeaVM) perlu di-compile sekali. Butuh JDK 17+.
        </p>
        <pre className="spd-embed__cmd">npm run build:spd</pre>
        <p className="spd-embed__copy">
          Atau jalankan dev dengan auto-check: <code>npm run dev:spd</code>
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
            <>
              <span className="spd-embed__power">PWR {buildInitPayload()?.power.combatPower ?? '—'}</span>
              <span className="spd-embed__live">● LIVE</span>
            </>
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
        onLoad={handleIframeLoad}
        onError={() => setLoadError('Gagal memuat dungeon web bundle.')}
      />
    </div>
  );
}
