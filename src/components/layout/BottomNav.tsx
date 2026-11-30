import { BarChart3, HeartPulse, Home, Sparkles, User } from 'lucide-react';

export type NavTab = 'dashboard' | 'analytics' | 'profile';

interface BottomNavProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
}

export function BottomNav({ activeTab, onTabChange }: BottomNavProps) {
  const navButtonClass = (tab: NavTab) =>
    `flex flex-col lg:flex-row items-center justify-center lg:justify-start gap-0.5 lg:gap-3 px-3.5 lg:px-4 py-1.5 lg:py-2.5 rounded-2xl text-xs lg:text-sm font-medium transition-all duration-200 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#16221d] ${
      activeTab === tab
        ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-semibold shadow-md shadow-emerald-600/20 scale-[1.02] motion-reduce:transform-none'
        : 'text-slate-500 hover:text-slate-900 hover:bg-emerald-50/70 dark:text-[#94a89e] dark:hover:text-[#eef5f0] dark:hover:bg-emerald-500/10'
    }`;

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-2rem)] max-w-md lg:inset-y-0 lg:left-0 lg:bottom-0 lg:translate-x-0 lg:w-64 lg:max-w-none lg:flex lg:flex-col lg:bg-white/90 lg:backdrop-blur-xl lg:border-r lg:border-emerald-100/90 lg:px-4 lg:py-6 lg:dark:bg-[#16221d]/95 lg:dark:border-emerald-500/15"
    >
      <div className="hidden lg:flex items-center gap-3 px-2.5 pb-5 mb-5 border-b border-emerald-100/80 dark:border-white/10">
        <div className="flex items-center justify-center w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-600/20">
          <HeartPulse className="w-5 h-5" aria-hidden="true" />
        </div>
        <div>
          <p className="text-sm font-bold tracking-tight text-slate-900 dark:text-[#eef5f0]">Joof Health</p>
          <p className="text-xs text-emerald-700 font-medium dark:text-emerald-300">Mindful Nutrition</p>
        </div>
      </div>

      <div className="flex items-center justify-around bg-white/90 backdrop-blur-xl border border-emerald-100/90 shadow-xl shadow-slate-900/10 rounded-3xl px-2.5 py-2 dark:bg-[#16221d]/95 dark:border-emerald-500/15 dark:shadow-black/40 lg:flex-1 lg:flex-col lg:items-stretch lg:justify-start lg:gap-2 lg:bg-transparent lg:backdrop-blur-none lg:border-0 lg:shadow-none lg:rounded-none lg:p-0 lg:dark:bg-transparent">
        <button
          type="button"
          onClick={() => onTabChange('dashboard')}
          aria-current={activeTab === 'dashboard' ? 'page' : undefined}
          className={navButtonClass('dashboard')}
        >
          <Home className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>Dashboard</span>
        </button>

        <button
          type="button"
          onClick={() => onTabChange('analytics')}
          aria-current={activeTab === 'analytics' ? 'page' : undefined}
          className={navButtonClass('analytics')}
        >
          <BarChart3 className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>Analytics</span>
        </button>

        <button
          type="button"
          onClick={() => onTabChange('profile')}
          aria-current={activeTab === 'profile' ? 'page' : undefined}
          className={navButtonClass('profile')}
        >
          <User className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>Profile</span>
        </button>
      </div>

      <div className="hidden lg:block mt-auto pt-4">
        <div className="rounded-2xl border border-emerald-200/70 bg-gradient-to-br from-emerald-50/90 via-white to-teal-50/70 p-3.5 dark:border-emerald-500/20 dark:from-[#162821] dark:via-[#16221d] dark:to-[#13201b]">
          <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300">
            <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
            <p className="text-xs font-semibold">Wellness Rhythm</p>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-[#94a89e]">
            Small consistent habits compound into lasting vitality.
          </p>
        </div>
      </div>
    </nav>
  );
}
