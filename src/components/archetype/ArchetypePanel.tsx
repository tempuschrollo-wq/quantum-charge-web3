import { useState } from 'react';
import type { ActiveArchetypeId } from '@/types/archetype';
import { PixelButton } from '@/components/ui/PixelButton';
import { PixelPanel } from '@/components/ui/PixelPanel';
import { useArchetype } from '@/hooks/useArchetype';
import { getActiveArchetypes, getArchetype } from '@/utils/archetype';

export function ArchetypePanel() {
  const { player, changeArchetype, canChangeArchetype, changeCost, premiumUnlocked, isProcessing } =
    useArchetype();
  const [selected, setSelected] = useState<ActiveArchetypeId | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [showChange, setShowChange] = useState(false);

  if (!player?.archetype) return null;

  const current = getArchetype(player.archetype);
  const active = getActiveArchetypes().filter((a) => a.id !== player.archetype);

  const handleChange = async () => {
    if (!selected) return;
    setMessage(null);
    const result = await changeArchetype(selected);
    setMessage(result.message);
    if (result.success) {
      setShowChange(false);
      setSelected(null);
    }
  };

  return (
    <PixelPanel title="Archetype">
      {current && (
        <div className="space-y-2 text-[8px]">
          <div className="flex items-center gap-3">
            <span className="text-3xl">{current.icon}</span>
            <div>
              <p className="text-dungeon-accent">{current.name}</p>
              <p className="text-[7px] text-dungeon-muted">{current.primaryWeapon}</p>
            </div>
          </div>

          {player.baseStats && (
            <div className="grid grid-cols-2 gap-1 mt-2">
              <p>ATK: <span className="text-dungeon-gold">{player.baseStats.attack}</span></p>
              <p>DEF: <span className="text-dungeon-gold">{player.baseStats.defense}</span></p>
              <p>INT: <span className="text-dungeon-quc">{player.baseStats.intelligence}</span></p>
              <p>AGI: <span className="text-dungeon-success">{player.baseStats.agility}</span></p>
            </div>
          )}

          <div className="pixel-divider" />

          {!showChange ? (
            <PixelButton
              variant="default"
              className="w-full text-[7px]"
              onClick={() => setShowChange(true)}
            >
              {premiumUnlocked
                ? 'CHANGE ARCHETYPE (FREE)'
                : `CHANGE ARCHETYPE (${changeCost.qucAmount} $QUC)`}
            </PixelButton>
          ) : (
            <div className="space-y-2">
              <p className="text-[7px] text-dungeon-burn">
                {premiumUnlocked
                  ? 'Premium hero owned — swap any class for free.'
                  : `Burns ${changeCost.qucAmount} $QUC (~$${changeCost.usdEstimate}) — permanent`}
              </p>
              <div className="flex flex-wrap gap-2">
                {active.map((arch) => (
                  <PixelButton
                    key={arch.id}
                    variant={selected === arch.id ? 'primary' : 'default'}
                    className="text-[7px]"
                    onClick={() => setSelected(arch.id as ActiveArchetypeId)}
                  >
                    {arch.icon} {arch.name}
                  </PixelButton>
                ))}
              </div>
              <div className="flex gap-2">
                <PixelButton
                  variant="primary"
                  disabled={!selected || !canChangeArchetype || isProcessing}
                  onClick={handleChange}
                  className="flex-1 text-[7px]"
                >
                  {isProcessing ? 'SWAPPING...' : 'CONFIRM CHANGE'}
                </PixelButton>
                <PixelButton
                  variant="default"
                  onClick={() => {
                    setShowChange(false);
                    setSelected(null);
                    setMessage(null);
                  }}
                  className="text-[7px]"
                >
                  CANCEL
                </PixelButton>
              </div>
              {!canChangeArchetype && !premiumUnlocked && (
                <p className="text-[7px] text-dungeon-danger text-center">
                  Need {changeCost.qucAmount} $QUC to change archetype
                </p>
              )}
            </div>
          )}

          {message && (
            <p
              className={`text-[7px] text-center ${message.includes('burned') || message.includes('Changed') || message.includes('free') || message.includes('Premium') ? 'text-dungeon-success' : 'text-dungeon-danger'}`}
            >
              {message}
            </p>
          )}
        </div>
      )}
    </PixelPanel>
  );
}
