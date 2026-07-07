import type { ReactNode } from 'react';
import type { NavPage } from '@/types';
import { MobilePhantomBanner } from '@/components/wallet/MobilePhantomBanner';
import { Sidebar } from '@/components/layout/Sidebar';
import { TopBar } from '@/components/layout/TopBar';

interface GameShellProps {
  currentPage: NavPage;
  onNavigate: (page: NavPage) => void;
  isLoading?: boolean;
  isOfflineMode?: boolean;
  children: ReactNode;
}

export function GameShell({
  currentPage,
  onNavigate,
  isLoading,
  isOfflineMode,
  children,
}: GameShellProps) {
  return (
    <div className="game-shell">
      <Sidebar currentPage={currentPage} onNavigate={onNavigate} />
      <div className="game-shell__main">
        <TopBar currentPage={currentPage} isLoading={isLoading} isOfflineMode={isOfflineMode} />
        <MobilePhantomBanner />
        <main className="game-shell__content">{children}</main>
      </div>
    </div>
  );
}
