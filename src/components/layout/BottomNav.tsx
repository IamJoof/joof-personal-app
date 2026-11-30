import { BarChart3, HeartPulse, Home, Plus, User } from 'lucide-react';

export type NavTab = 'dashboard' | 'analytics' | 'profile';

interface BottomNavProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  onOpenMeasurer: () => void;
}

export function BottomNav({ activeTab, onTabChange, onOpenMeasurer }: BottomNavProps) {
  const navButtonClass = (tab: NavTab) =>
    `flex flex-col lg:flex-row items-center justify-center lg:justify-start gap-0.5 lg:gap-3 px-3 lg:px-3.5 py-1.5 lg:py-2.5 rounded-2xl lg:rounded-xl text-xs lg:text-sm font-medium transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 ${
      activeTab === tab
        ? 'text-emerald-700 bg-emerald-50 font-semibold lg:ring-1 lg:ring-emerald-200/70'
        : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100/80'
    }`;

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-2rem)] max-w-md lg:inset-y-0 lg:left-0 lg:bottom-0 lg:translate-x-0 lg:w-64 lg:max-w-none lg:flex lg:flex-col lg:bg-white lg:border-r lg:border-slate-200/80 lg:px-4 lg:py-6"
    >
      <div className="hidden lg:flex items-center gap-3 px-2.5 pb-5 mb-4 border-b border-slate-100">
        <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-emerald-600 text-white shadow-sm">
          <HeartPulse className="w-5 h-5" aria-hidden="true" />
        </div>
        <div>
          <p className="text-sm font-bold tracking-tight text-slate-900">Joof Health</p>
          <p className="text-xs text-slate-500">Clinical Wellness</p>
        </div>
      </div>

      <div className="flex items-center justify-around bg-white/95 backdrop-blur-md border border-slate-200/80 shadow-lg shadow-slate-900/5 rounded-3xl px-3 py-2 lg:flex-1 lg:flex-col lg:items-stretch lg:justify-start lg:gap-1.5 lg:bg-transparent lg:backdrop-blur-none lg:border-0 lg:shadow-none lg:rounded-none lg:p-0">
        <button
          type="button"
          onClick={() => onTabChange('dashboard')}
          aria-current={activeTab === 'dashboard' ? 'page' : undefined}
          className={`order-1 ${navButtonClass('dashboard')}`}
        >
          <Home className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>Dashboard</span>
        </button>

        <button
          type="button"
          onClick={onOpenMeasurer}
          aria-label="Add food"
          className="order-2 lg:order-last lg:mt-auto flex items-center justify-center w-12 h-12 -mt-5 lg:w-full lg:h-11 lg:px-4 lg:gap-2 rounded-full lg:rounded-xl bg-emerald-600 text-white shadow-md shadow-emerald-600/25 lg:shadow-sm hover:bg-emerald-700 active:scale-95 lg:active:scale-[0.99] transition-all motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
        >
          <Plus className="w-6 h-6 lg:w-5 lg:h-5 shrink-0" aria-hidden="true" />
          <span className="hidden lg:inline text-sm font-semibold">Log Food</span>
        </button>

        <button
          type="button"
          onClick={() => onTabChange('analytics')}
          aria-current={activeTab === 'analytics' ? 'page' : undefined}
          className={`order-3 lg:order-2 ${navButtonClass('analytics')}`}
        >
          <BarChart3 className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>Analytics</span>
        </button>

        <button
          type="button"
          onClick={() => onTabChange('profile')}
          aria-current={activeTab === 'profile' ? 'page' : undefined}
          className={`order-4 lg:order-3 ${navButtonClass('profile')}`}
        >
          <User className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>Profile</span>
        </button>
      </div>
    </nav>
  );
}
