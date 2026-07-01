import type { NavPage } from '@/types';
import { getNavItemsBySection, NAV_SECTIONS } from '@/data/navigation';
import { SidebarBrandStorm } from '@/components/layout/SidebarBrandStorm';

interface SidebarProps {
  currentPage: NavPage;
  onNavigate: (page: NavPage) => void;
}

export function Sidebar({ currentPage, onNavigate }: SidebarProps) {
  return (
    <aside className="game-sidebar" aria-label="Main navigation">
      <div className="game-sidebar__brand">
        <SidebarBrandStorm />
      </div>

      <nav className="game-sidebar__nav">
        {NAV_SECTIONS.map((section) => (
          <div key={section.id} className="game-sidebar__section">
            <p className="game-sidebar__section-label">{section.label}</p>
            <ul className="game-sidebar__list">
              {getNavItemsBySection(section.id).map((item) => {
                const active = currentPage === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      className={`game-sidebar__link ${active ? 'game-sidebar__link--active' : ''}`}
                      onClick={() => onNavigate(item.id)}
                      aria-current={active ? 'page' : undefined}
                    >
                      <img
                        src={item.iconSrc}
                        alt=""
                        className="game-sidebar__icon-img"
                        aria-hidden
                        draggable={false}
                      />
                      <span>{item.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="game-sidebar__footer">
        <p className="game-sidebar__tagline">Semi-idle RPG · Web3</p>
      </div>
    </aside>
  );
}
