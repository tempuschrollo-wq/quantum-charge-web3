import { useState } from 'react';
import type { ActiveArchetypeId } from '@/types/archetype';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
import { useArchetype } from '@/hooks/useArchetype';
import { getActiveArchetypes, getArchetype } from '@/utils/archetype';

export function ArchetypePanel() {
  const { player, changeArchetype, changeCost, premiumUnlocked, isProcessing } =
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
    <Panel title="Archetype" className="archetype-panel">
      {current && (
        <div className="archetype-panel__current">
          <div className="archetype-panel__header">
            <span className="archetype-panel__icon" aria-hidden>
              {current.icon}
            </span>
            <div>
              <p className="archetype-panel__name">{current.name}</p>
              <p className="archetype-panel__weapon">{current.primaryWeapon}</p>
            </div>
          </div>

          {player.baseStats && (
            <div className="archetype-panel__stats">
              <p>
                ATK: <span className="text-dungeon-gold">{player.baseStats.attack}</span>
              </p>
              <p>
                DEF: <span className="text-dungeon-gold">{player.baseStats.defense}</span>
              </p>
              <p>
                INT: <span className="text-dungeon-quc">{player.baseStats.intelligence}</span>
              </p>
              <p>
                AGI: <span className="text-dungeon-success">{player.baseStats.agility}</span>
              </p>
            </div>
          )}

          {!showChange ? (
            <Button
              variant="default"
              className="archetype-panel__change-btn"
              disabled={isProcessing}
              onClick={() => setShowChange(true)}
            >
              Change archetype
            </Button>
          ) : (
            <div className="archetype-panel__picker">
              <p className="archetype-panel__picker-label">Select new class</p>
              <div className="archetype-panel__options">
                {active.map((arch) => (
                  <button
                    key={arch.id}
                    type="button"
                    className={`archetype-panel__option ${selected === arch.id ? 'archetype-panel__option--selected' : ''}`}
                    onClick={() => setSelected(arch.id as ActiveArchetypeId)}
                  >
                    <span aria-hidden>{arch.icon}</span> {arch.name}
                  </button>
                ))}
              </div>
              <p className="archetype-panel__cost">
                {premiumUnlocked
                  ? 'Free swap (premium hero owned)'
                  : `Burn ${changeCost.qucAmount} $QUC (~$${changeCost.usdEstimate})`}
              </p>
              <div className="archetype-panel__actions">
                <Button
                  variant="primary"
                  disabled={
                    !selected ||
                    isProcessing ||
                    (!premiumUnlocked && (player?.qucBalance ?? 0) < changeCost.qucAmount)
                  }
                  onClick={handleChange}
                >
                  Confirm
                </Button>
                <Button
                  variant="default"
                  disabled={isProcessing}
                  onClick={() => {
                    setShowChange(false);
                    setSelected(null);
                  }}
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}

          {message && <p className="archetype-panel__message">{message}</p>}
        </div>
      )}
    </Panel>
  );
}
