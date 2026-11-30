import { BarChart3, Home, Plus, User } from 'lucide-react';

export type NavTab = 'dashboard' | 'analytics' | 'profile';

interface BottomNavProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  onOpenMeasurer: () => void;
}

export function BottomNav({ activeTab, onTabChange, onOpenMeasurer }: BottomNavProps) {
  const navButtonClass = (tab: NavTab) =>
    `flex flex-col items-center justify-center gap-0.5 px-3 py-1.5 rounded-2xl text-xs font-medium transition-colors ${
      activeTab === tab
        ? 'text-slate-900 bg-pastel-sage/80'
        : 'text-slate-500 hover:text-slate-800'
    }`;

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-2rem)] max-w-md"
    >
      <div className="flex items-center justify-around bg-white/95 backdrop-blur-md border border-slate-200/80 shadow-lg shadow-slate-900/5 rounded-3xl px-3 py-2">
        <button
          type="button"
          onClick={() => onTabChange('dashboard')}
          aria-current={activeTab === 'dashboard' ? 'page' : undefined}
          className={navButtonClass('dashboard')}
        >
          <Home className="w-5 h-5" aria-hidden="true" />
          <span>Dashboard</span>
        </button>

        <button
          type="button"
          onClick={onOpenMeasurer}
          aria-label="Add food"
          className="flex items-center justify-center w-12 h-12 -mt-5 rounded-full bg-slate-900 text-white shadow-md shadow-slate-900/20 hover:bg-slate-800 active:scale-95 transition-transform"
        >
          <Plus className="w-6 h-6" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => onTabChange('analytics')}
          aria-current={activeTab === 'analytics' ? 'page' : undefined}
          className={navButtonClass('analytics')}
        >
          <BarChart3 className="w-5 h-5" aria-hidden="true" />
          <span>Analytics</span>
        </button>

        <button
          type="button"
          onClick={() => onTabChange('profile')}
          aria-current={activeTab === 'profile' ? 'page' : undefined}
          className={navButtonClass('profile')}
        >
          <User className="w-5 h-5" aria-hidden="true" />
          <span>Profile</span>
        </button>
      </div>
    </nav>
  );
}
