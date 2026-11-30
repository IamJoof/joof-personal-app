import { AlertTriangle, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { useHealth } from '../../state/HealthContext';
import { BottomNav, type NavTab } from './BottomNav';

interface AppShellProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  onOpenMeasurer: () => void;
  children: ReactNode;
}

export function AppShell({
  activeTab,
  onTabChange,
  onOpenMeasurer,
  children,
}: AppShellProps) {
  const { storageWarning, clearStorageWarning } = useHealth();

  return (
    <div className="min-h-screen bg-[#faf9f6] text-slate-800">
      <div className="max-w-md mx-auto min-h-screen px-4 pt-4 pb-28">
        {storageWarning && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900"
          >
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-amber-600" aria-hidden="true" />
            <p className="flex-1 leading-snug">{storageWarning}</p>
            <button
              type="button"
              onClick={clearStorageWarning}
              aria-label="Dismiss storage warning"
              className="rounded-lg p-1 text-amber-700 hover:bg-amber-100 transition-colors"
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
        onOpenMeasurer={onOpenMeasurer}
      />
    </div>
  );
}
