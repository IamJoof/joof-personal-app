import { Sparkles, Trophy, X } from 'lucide-react';
import { useEffect } from 'react';

export type CelebrationKind = 'water' | 'macros';

interface CelebrationToastProps {
  kind: CelebrationKind;
  title: string;
  description: string;
  onDismiss: () => void;
  autoDismissMs?: number;
}

const KIND_STYLES: Record<
  CelebrationKind,
  {
    container: string;
    iconBox: string;
    closeBtn: string;
  }
> = {
  water: {
    container:
      'border-sky-200/90 bg-white/95 ring-1 ring-sky-200/70 shadow-[0_14px_34px_-10px_rgba(14,165,233,0.28)] dark:border-sky-400/30 dark:bg-[#16221d]/95 dark:ring-sky-400/20 dark:shadow-black/50',
    iconBox: 'bg-gradient-to-br from-sky-400 to-cyan-500 text-white shadow-sm shadow-sky-500/25',
    closeBtn:
      'text-slate-400 hover:bg-sky-50 hover:text-sky-700 focus-visible:ring-sky-500 dark:text-[#7c9287] dark:hover:bg-sky-500/15 dark:hover:text-sky-300',
  },
  macros: {
    container:
      'border-emerald-200/90 bg-white/95 ring-1 ring-emerald-200/70 shadow-[0_14px_34px_-10px_rgba(16,185,129,0.28)] dark:border-emerald-400/30 dark:bg-[#16221d]/95 dark:ring-emerald-400/20 dark:shadow-black/50',
    iconBox:
      'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm shadow-emerald-600/25',
    closeBtn:
      'text-slate-400 hover:bg-emerald-50 hover:text-emerald-700 focus-visible:ring-emerald-500 dark:text-[#7c9287] dark:hover:bg-emerald-500/15 dark:hover:text-emerald-300',
  },
};

export function CelebrationToast({
  kind,
  title,
  description,
  onDismiss,
  autoDismissMs = 4500,
}: CelebrationToastProps) {
  useEffect(() => {
    if (autoDismissMs <= 0) {
      return undefined;
    }

    const timerId = window.setTimeout(onDismiss, autoDismissMs);
    return () => window.clearTimeout(timerId);
  }, [autoDismissMs, onDismiss]);

  const styles = KIND_STYLES[kind];
  const Icon = kind === 'water' ? Sparkles : Trophy;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`animate-toast-in fixed bottom-20 left-4 right-4 sm:left-auto sm:bottom-6 sm:right-6 z-40 max-w-sm rounded-2xl border p-3.5 backdrop-blur-md ${styles.container}`}
    >
      <div className="flex items-start gap-3">
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${styles.iconBox}`}
          aria-hidden="true"
        >
          <Icon className="h-4 w-4" />
        </span>

        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-[#1a1d1a] dark:text-[#eef5f0]">{title}</p>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-[#94a89e]">{description}</p>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss celebration"
          className={`rounded-lg p-1 transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 ${styles.closeBtn}`}
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
