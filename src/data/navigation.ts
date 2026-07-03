import type { NavPage } from '@/types';
import { NAV_ICON } from '@/lib/assets/navAssets';

export interface NavItem {
  id: NavPage;
  label: string;
  iconSrc: string;
  section: 'you' | 'gameplay';
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: 'Character', iconSrc: NAV_ICON.home, section: 'you' },
  { id: 'heroes', label: 'Hero Gallery', iconSrc: NAV_ICON.heroes, section: 'you' },
  { id: 'wallet', label: 'Wallet', iconSrc: NAV_ICON.wallet, section: 'you' },
  { id: 'dungeon', label: 'Dungeons', iconSrc: NAV_ICON.dungeon, section: 'gameplay' },
  { id: 'leaderboard', label: 'Leaderboard', iconSrc: NAV_ICON.leaderboard, section: 'gameplay' },
  { id: 'monster', label: 'Monster Fields', iconSrc: NAV_ICON.monster, section: 'gameplay' },
  { id: 'merchant', label: 'Merchant', iconSrc: NAV_ICON.merchant, section: 'gameplay' },
];

export const PAGE_TITLES: Record<NavPage, string> = {
  home: 'Character',
  heroes: 'Hero Gallery',
  wallet: 'Wallet',
  dungeon: 'Dungeons',
  leaderboard: 'Leaderboard',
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
