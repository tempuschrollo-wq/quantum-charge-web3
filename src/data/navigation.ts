import type { NavPage } from '@/types';

export interface NavItem {
  id: NavPage;
  label: string;
  icon: string;
  section: 'you' | 'gameplay';
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: 'Character', icon: '🧙', section: 'you' },
  { id: 'heroes', label: 'Hero Gallery', icon: '✨', section: 'you' },
  { id: 'wallet', label: 'Wallet', icon: '💎', section: 'you' },
  { id: 'dungeon', label: 'Dungeons', icon: '⚔', section: 'gameplay' },
  { id: 'monster', label: 'Monster Fields', icon: '👾', section: 'gameplay' },
  { id: 'merchant', label: 'Merchant', icon: '🏪', section: 'gameplay' },
];

export const PAGE_TITLES: Record<NavPage, string> = {
  home: 'Character',
  heroes: 'Hero Gallery',
  wallet: 'Wallet',
  dungeon: 'Dungeons',
  monster: 'Monster Fields',
  merchant: 'Merchant',
};

export const NAV_SECTIONS: { id: NavItem['section']; label: string }[] = [
  { id: 'you', label: 'You' },
  { id: 'gameplay', label: 'Gameplay' },
];

export function getPageTitle(page: NavPage): string {
  return PAGE_TITLES[page];
}

export function getNavItemsBySection(section: NavItem['section']): NavItem[] {
  return NAV_ITEMS.filter((item) => item.section === section);
}
