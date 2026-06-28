import { useState } from 'react';
import type { ActiveArchetypeId } from '@/types/archetype';
import {
  DEFAULT_CHARACTER_CUSTOMIZATION,
  GENDER_OPTIONS,
  type CharacterCustomization,
  type CharacterGender,
} from '@/types/character';
import { CharacterPreview } from '@/components/character/CharacterPreview';
import { PixelButton } from '@/components/ui/PixelButton';
import { PixelPanel } from '@/components/ui/PixelPanel';
import { useCharacterCreation } from '@/hooks/useCharacterCreation';
import { getDefaultSkinId } from '@/lib/characters/heroSkins';
import { computePlayerBaseStats, getActiveArchetypes, getArchetype } from '@/utils/archetype';

interface CharacterCreationProps {
  title?: string;
  subtitle?: string;
  onComplete?: () => void;
}

const USERNAME_MIN = 3;
const USERNAME_MAX = 16;
const USERNAME_PATTERN = /^[a-zA-Z0-9_]+$/;

function SectionLabel({ children }: { children: string }) {
  return <p className="character-creation-label">{children}</p>;
}

function validateUsername(value: string): string | null {
  const trimmed = value.trim();
  if (trimmed.length < USERNAME_MIN) return `Min ${USERNAME_MIN} characters.`;
  if (trimmed.length > USERNAME_MAX) return `Max ${USERNAME_MAX} characters.`;
  if (!USERNAME_PATTERN.test(trimmed)) return 'Letters, numbers, underscore only.';
  return null;
}

export function CharacterCreation({
  title = 'Create Your Character',
  subtitle = 'Choose your name, class, and gender. Hero skins unlock in-game later.',
  onComplete,
}: CharacterCreationProps) {
  const { createCharacter, isProcessing, error: hookError } = useCharacterCreation();
  const [custom, setCustom] = useState<CharacterCustomization>(DEFAULT_CHARACTER_CUSTOMIZATION);
  const [username, setUsername] = useState('');
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const archetypes = getActiveArchetypes();
  const selectedArch = getArchetype(custom.archetype);
  const usernameError = username.trim() ? validateUsername(username) : null;
  const baseStats = selectedArch ? computePlayerBaseStats(custom.archetype, 1, null) : null;

  const patch = <K extends keyof CharacterCustomization>(key: K, value: CharacterCustomization[K]) => {
    setCustom((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'archetype' || key === 'gender') {
        const arch = key === 'archetype' ? (value as ActiveArchetypeId) : prev.archetype;
        const gen = key === 'gender' ? (value as CharacterGender) : prev.gender;
        next.skinId = getDefaultSkinId(arch, gen);
      }
      return next;
    });
    setMessage(null);
  };

  const displayError = message?.type === 'error' ? message.text : hookError;

  const handleConfirm = async () => {
    setMessage(null);
    const trimmed = username.trim();
    const nameErr = validateUsername(trimmed);
    if (nameErr) {
      setMessage({ text: nameErr, type: 'error' });
      return;
    }

    const result = await createCharacter(custom, trimmed);
    if (result.success) {
      setMessage({ text: result.message, type: 'success' });
      onComplete?.();
    } else {
      setMessage({ text: result.message, type: 'error' });
    }
  };

  return (
    <div className="character-creation-overlay">
      <PixelPanel title={title} highlight className="character-creation-panel w-full max-w-[640px]">
        <p className="character-creation-subtitle">{subtitle}</p>

        <div className="character-creation-body">
          <aside className="character-creation-preview">
            <CharacterPreview customization={custom} variant="stage" />
            {selectedArch && (
              <p className="character-creation-preview-caption">
                {selectedArch.icon} {selectedArch.name}
              </p>
            )}
          </aside>

          <div className="character-creation-options">
            <section>
              <SectionLabel>Username</SectionLabel>
              <input
                type="text"
                value={username}
                maxLength={USERNAME_MAX}
                disabled={isProcessing}
                placeholder="Hero name"
                className="character-creation-username"
                onChange={(e) => {
                  setUsername(e.target.value);
                  setMessage(null);
                }}
              />
              {usernameError && <p className="character-creation-field-error">{usernameError}</p>}
            </section>

            <section>
              <SectionLabel>Archetype</SectionLabel>
              <div className="character-archetype-grid">
                {archetypes.map((arch) => {
                  const id = arch.id as ActiveArchetypeId;
                  const selected = custom.archetype === id;
                  return (
                    <button
                      key={arch.id}
                      type="button"
                      disabled={isProcessing}
                      onClick={() => patch('archetype', id)}
                      className={`character-archetype-btn character-archetype-btn--${id} ${
                        selected ? 'character-archetype-btn--active' : ''
                      }`}
                    >
                      <span className="character-archetype-icon">{arch.icon}</span>
                      <span className="character-archetype-name">{arch.name}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            <section>
              <SectionLabel>Gender</SectionLabel>
              <div className="character-gender-row">
                {GENDER_OPTIONS.map((opt) => (
                  <PixelButton
                    key={opt.id}
                    variant={custom.gender === opt.id ? 'primary' : 'default'}
                    disabled={isProcessing}
                    className="character-gender-btn"
                    onClick={() => patch('gender', opt.id as CharacterGender)}
                  >
                    {opt.label}
                  </PixelButton>
                ))}
              </div>
            </section>

            {baseStats && (
              <section className="character-creation-stats">
                <SectionLabel>Stats (Lv.1)</SectionLabel>
                <div className="character-creation-statgrid">
                  <span>
                    ATK <b>{baseStats.attack}</b>
                  </span>
                  <span>
                    DEF <b>{baseStats.defense}</b>
                  </span>
                  <span>
                    INT <b>{baseStats.intelligence}</b>
                  </span>
                  <span>
                    AGI <b>{baseStats.agility}</b>
                  </span>
                </div>
              </section>
            )}

            <PixelButton
              variant="primary"
              className="w-full character-creation-confirm"
              disabled={isProcessing || !username.trim() || !!usernameError}
              onClick={handleConfirm}
            >
              {isProcessing ? 'CREATING...' : 'BEGIN ADVENTURE'}
            </PixelButton>

            {(message || displayError) && (
              <div
                className={`character-creation-feedback ${
                  message?.type === 'success'
                    ? 'character-creation-feedback--success'
                    : 'character-creation-feedback--error'
                }`}
                role="alert"
              >
                <p>{message?.text ?? displayError}</p>
              </div>
            )}
          </div>
        </div>
      </PixelPanel>
    </div>
  );
}
