import { Home, BookOpen, BarChart3, User, Plus } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { APP_TEXT } from '../i18n/zhCN';

interface BottomNavProps {
  onAddClick: () => void;
}

const navItemClass = ({ isActive }: { isActive: boolean }) =>
  `flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
    isActive ? 'text-cocoa' : 'text-muted'
  }`;

export function BottomNav({ onAddClick }: BottomNavProps) {
  return (
    <nav className="fixed bottom-0 left-1/2 z-30 w-full max-w-[480px] -translate-x-1/2 border-t border-milk/80 bg-card/95 backdrop-blur-md safe-bottom">
      <div className="grid h-16 grid-cols-5 items-center px-2">
        <NavLink to="/" end className={navItemClass}>
          <Home className="h-5 w-5" />
          <span>{APP_TEXT.nav.home}</span>
        </NavLink>

        <NavLink to="/collection" className={navItemClass}>
          <BookOpen className="h-5 w-5" />
          <span>{APP_TEXT.nav.collection}</span>
        </NavLink>

        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={onAddClick}
            aria-label={APP_TEXT.nav.add}
            className="flex h-12 w-12 -translate-y-2 items-center justify-center rounded-full bg-cocoa text-white shadow-float transition-transform active:scale-95"
          >
            <Plus className="h-6 w-6 stroke-[2.5]" />
          </button>
        </div>

        <NavLink to="/stats" className={navItemClass}>
          <BarChart3 className="h-5 w-5" />
          <span>{APP_TEXT.nav.stats}</span>
        </NavLink>

        <NavLink to="/profile" className={navItemClass}>
          <User className="h-5 w-5" />
          <span>{APP_TEXT.nav.profile}</span>
        </NavLink>
      </div>
    </nav>
  );
}
