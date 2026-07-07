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
import { gateTargetDepth } from '@/lib/spd/heroBridge';
import { computeSpdPowerBonuses } from '@/lib/spd/powerSync';
import { resolveSpdRunHero } from '@/lib/spd/runHero';

interface SpdDungeonEmbedProps {
  player: Player;
  gears: PlayerGears;
  dungeonLevel: number;
  sessionId?: string;
  runHeroSkinId: string;
  healthPotions: number;
  manaPotions: number;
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
  runHeroSkinId,
  healthPotions,
  manaPotions,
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

    const runHero = resolveSpdRunHero(player, runHeroSkinId);
    if (!runHero) return null;

    const owned = player.ownedPremiumSkins ?? [];
    const power = computeSpdPowerBonuses({
      archetype: runHero.archetype,
      baseStats: player.baseStats,
      heroSkinId: runHero.heroSkinId,
      gears,
      foodBuff: player.activeFoodBuff,
      usePremium: runHero.usePremium,
      player: { ...player, archetype: runHero.archetype },
    });

    return {
      sessionId,
      dungeonLevel,
      targetDepth,
      archetype: runHero.archetype,
      spdClass: runHero.spdClass,
      spdDisplayClass: runHero.spdDisplayClass,
      heroGender: runHero.heroGender,
      ownedPremiumSkins: owned,
      premiumUnlocked: runHero.premiumUnlocked,
      premiumSkinId: runHero.premiumSkinId,
      heroSkinId: runHero.heroSkinId,
      runHeroSkinId: runHero.runHeroSkinId,
      usePremium: runHero.usePremium,
      power,
      healthPotions,
      manaPotions,
      foodBuffId: player.activeFoodBuff?.foodId ?? null,
    };
  }, [player, gears, sessionId, dungeonLevel, targetDepth, runHeroSkinId, healthPotions, manaPotions]);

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
  }, [iframeReady, postInit, runHeroSkinId, healthPotions, manaPotions]);

  const handleIframeLoad = () => {
    postInit();
    window.setTimeout(() => {
      if (!iframeReady) postInit();
    }, 500);
  };

  if (bundleMissing) {
    return (
      <div className="spd-embed spd-embed--missing raven-panel">
        <h3 className="spd-embed__title">Dungeon bundle not built</h3>
        <p className="spd-embed__copy">
          Shattered Pixel Dungeon (TeaVM) must be compiled once. Requires JDK 17+.
        </p>
        <pre className="spd-embed__cmd">npm run build:spd</pre>
        <p className="spd-embed__copy">
          Or run dev with auto-check: <code>npm run dev:spd</code>
        </p>
        <PixelButton variant="default" onClick={onAbandon}>
          ← Back to Gate Lobby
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
        onError={() => setLoadError('Failed to load dungeon web bundle.')}
      />
    </div>
  );
}
