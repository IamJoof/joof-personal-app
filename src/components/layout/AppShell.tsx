import { AlertTriangle, HeartPulse, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { useHealth } from '../../state/HealthContext';
import { BottomNav, type NavTab } from './BottomNav';
import { LiveClock } from './LiveClock';

interface AppShellProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  children: ReactNode;
}

export function AppShell({
  activeTab,
  onTabChange,
  children,
}: AppShellProps) {
  const { storageWarning, clearStorageWarning } = useHealth();

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-gradient-to-br from-[#f3faf4] via-[#faf9f6] to-[#edf6f0] text-[#1a1d1a] lg:pl-64">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="absolute -top-24 right-[-6rem] h-80 w-80 rounded-full bg-emerald-200/25 blur-3xl" />
        <div className="absolute top-1/3 left-[-5rem] h-72 w-72 rounded-full bg-amber-200/20 blur-3xl" />
        <div className="absolute bottom-[-5rem] right-1/4 h-72 w-72 rounded-full bg-sky-200/20 blur-3xl" />
      </div>

      <div className="relative z-10 max-w-6xl mx-auto min-h-screen px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 lg:pt-8 pb-28 lg:pb-10">
        <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-emerald-200/60 bg-white/80 px-3.5 py-2.5 shadow-sm backdrop-blur-md lg:justify-end lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none lg:backdrop-blur-none">
          <div className="flex items-center gap-2.5 lg:hidden">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm shadow-emerald-600/20">
              <HeartPulse className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-bold tracking-tight text-slate-900">Joof Health</p>
              <p className="text-[11px] text-slate-500">Live well, eat mindfully</p>
            </div>
          </div>
          <LiveClock />
        </div>

        {storageWarning && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-2xl border border-amber-200/90 bg-amber-50/95 px-4 py-3 text-sm text-amber-900 shadow-sm backdrop-blur-sm"
          >
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-amber-600" aria-hidden="true" />
            <p className="flex-1 leading-snug">{storageWarning}</p>
            <button
              type="button"
              onClick={clearStorageWarning}
              aria-label="Dismiss storage warning"
              className="rounded-lg p-1 text-amber-700 hover:bg-amber-100 transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}

        <main>{children}</main>
      </div>

      <BottomNav
        activeTab={activeTab}
        onTabChange={onTabChange}
      />
    </div>
  );
}
