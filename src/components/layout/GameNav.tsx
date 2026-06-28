import type { NavPage } from '@/types';
import { PixelButton } from '@/components/ui/PixelButton';

interface GameNavProps {
  currentPage: NavPage;
  onNavigate: (page: NavPage) => void;
}

const NAV_ITEMS: { id: NavPage; label: string; icon: string }[] = [
  { id: 'home', label: 'Home', icon: '🏠' },
  { id: 'dungeon', label: 'Dungeon', icon: '⚔' },
  { id: 'wallet', label: 'Wallet', icon: '💎' },
];

export function GameNav({ currentPage, onNavigate }: GameNavProps) {
  return (
    <nav className="flex flex-wrap gap-2 justify-center">
      {NAV_ITEMS.map((item) => (
        <PixelButton
          key={item.id}
          variant={currentPage === item.id ? 'primary' : 'default'}
          onClick={() => onNavigate(item.id)}
          className="min-w-[100px]"
        >
          <span className="mr-1">{item.icon}</span>
          {item.label}
        </PixelButton>
      ))}
    </nav>
  );
}
