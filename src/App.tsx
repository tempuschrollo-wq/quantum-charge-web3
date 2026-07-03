import { useState } from 'react';
import type { NavPage } from '@/types';
import { CharacterCreation } from '@/components/character/CharacterCreation';
import { GameShell } from '@/components/layout/GameShell';
import { usePlayerData } from '@/hooks/usePlayerData';
import { DungeonPage } from '@/pages/DungeonPage';
import { MonsterPage } from '@/pages/MonsterPage';
import { HeroShopPage } from '@/pages/HeroShopPage';
import { HomePage } from '@/pages/HomePage';
import { MerchantPage } from '@/pages/MerchantPage';
import { WalletPage } from '@/pages/WalletPage';
import { LeaderboardPage } from '@/pages/LeaderboardPage';

function renderPage(page: NavPage, onNavigate: (page: NavPage) => void) {
  switch (page) {
    case 'home':
      return <HomePage />;
    case 'heroes':
      return <HeroShopPage />;
    case 'dungeon':
      return <DungeonPage />;
    case 'leaderboard':
      return <LeaderboardPage onGoHeroGallery={() => onNavigate('heroes')} />;
    case 'monster':
      return <MonsterPage />;
    case 'merchant':
      return <MerchantPage />;
    case 'wallet':
      return <WalletPage />;
  }
}

export function App() {
  const [currentPage, setCurrentPage] = useState<NavPage>('home');
  const { needsNewPlayer, needsArchetypeSelection, connected, isLoading, isOfflineMode, player } =
    usePlayerData();

  const showCharacterCreation =
    connected && !isLoading && (needsNewPlayer || needsArchetypeSelection);
  const showSessionLoading = connected && isLoading;

  const handleCharacterCreated = () => {
    setCurrentPage('home');
  };

  return (
    <>
      <GameShell
        currentPage={currentPage}
        onNavigate={setCurrentPage}
        isLoading={showSessionLoading}
        isOfflineMode={isOfflineMode}
      >
        {renderPage(currentPage, setCurrentPage)}
      </GameShell>

      {showSessionLoading && (
        <div className="qc-loading-overlay" role="status" aria-live="polite">
          <p className="qc-loading-overlay__text">Loading adventurer data…</p>
        </div>
      )}

      {showCharacterCreation && (
        <CharacterCreation
          title="Welcome to Quantum Charge"
          subtitle="Pick your name, class, and gender. Premium heroes unlock in Hero Gallery later."
          onComplete={handleCharacterCreated}
        />
      )}

      {!showCharacterCreation && connected && !isLoading && player?.archetype && (
        <span className="sr-only">Player session active: {player.archetype}</span>
      )}
    </>
  );
}
