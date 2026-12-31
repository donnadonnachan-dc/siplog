import { BarChart3, BookOpen, Home, Plus, User } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { APP_TEXT } from '../i18n/zhCN';

interface BottomNavProps {
  onAddClick: () => void;
}

const navItemClass = ({ isActive }: { isActive: boolean }) =>
  `flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
    isActive ? 'text-espresso' : 'text-muted/80'
  }`;

export function BottomNav({ onAddClick }: BottomNavProps) {
  return (
    <nav className="fixed bottom-0 left-1/2 z-30 w-full max-w-[480px] -translate-x-1/2 border-t border-espresso/[0.08] bg-card/92 backdrop-blur-md safe-bottom">
      <div className="grid h-15 grid-cols-5 items-center px-2 py-2">
        <NavLink to="/" end className={navItemClass}>
          <Home className="h-[18px] w-[18px] stroke-[1.8]" />
          <span>{APP_TEXT.nav.home}</span>
        </NavLink>

        <NavLink to="/collection" className={navItemClass}>
          <BookOpen className="h-[18px] w-[18px] stroke-[1.8]" />
          <span>{APP_TEXT.nav.collection}</span>
        </NavLink>

        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={onAddClick}
            aria-label={APP_TEXT.nav.add}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-espresso text-white shadow-[0_6px_16px_-6px_rgba(62,53,47,0.45)] transition-transform active:scale-95"
          >
            <Plus className="h-5 w-5 stroke-[2.2]" />
          </button>
        </div>

        <NavLink to="/stats" className={navItemClass}>
          <BarChart3 className="h-[18px] w-[18px] stroke-[1.8]" />
          <span>{APP_TEXT.nav.stats}</span>
        </NavLink>

        <NavLink to="/profile" className={navItemClass}>
          <User className="h-[18px] w-[18px] stroke-[1.8]" />
          <span>{APP_TEXT.nav.profile}</span>
        </NavLink>
      </div>
    </nav>
  );
}
