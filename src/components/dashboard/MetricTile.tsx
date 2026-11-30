import type { ReactNode } from 'react';

export type MetricTileTone = 'peach' | 'sky' | 'lavender' | 'mint';

interface MetricTileProps {
  title: string;
  value: ReactNode;
  subtitle?: ReactNode;
  tone: MetricTileTone;
  icon: ReactNode;
  progressPct?: number;
  action?: ReactNode;
  onClick?: () => void;
  className?: string;
}

const TONE_STYLES: Record<
  MetricTileTone,
  {
    card: string;
    hover: string;
    badge: string;
    track: string;
    fill: string;
  }
> = {
  peach: {
    card: 'border-amber-200/70 bg-gradient-to-br from-[#fff8f2] via-white to-[#fef0e6]/70 dark:border-amber-400/20 dark:from-[#261e17] dark:via-[#16221d] dark:to-[#1d1c18]',
    hover: 'hover:border-amber-300/90 hover:shadow-amber-900/5 dark:hover:border-amber-400/40 dark:hover:shadow-black/30',
    badge:
      'bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-sm shadow-orange-500/25',
    track: 'bg-amber-100/80 dark:bg-amber-500/20',
    fill: 'bg-gradient-to-r from-amber-500 to-orange-500',
  },
  sky: {
    card: 'border-sky-200/70 bg-gradient-to-br from-[#f2f9fe] via-white to-[#e7f2fa]/70 dark:border-sky-400/20 dark:from-[#15242b] dark:via-[#16221d] dark:to-[#132127]',
    hover: 'hover:border-sky-300/90 hover:shadow-sky-900/5 dark:hover:border-sky-400/40 dark:hover:shadow-black/30',
    badge:
      'bg-gradient-to-br from-sky-400 to-cyan-500 text-white shadow-sm shadow-sky-500/25',
    track: 'bg-sky-100/90 dark:bg-sky-500/20',
    fill: 'bg-gradient-to-r from-sky-400 to-cyan-500',
  },
  lavender: {
    card: 'border-violet-200/70 bg-gradient-to-br from-[#f9f6ff] via-white to-[#f1ecfa]/70 dark:border-violet-400/20 dark:from-[#211b2b] dark:via-[#16221d] dark:to-[#1c1926]',
    hover: 'hover:border-violet-300/90 hover:shadow-violet-900/5 dark:hover:border-violet-400/40 dark:hover:shadow-black/30',
    badge:
      'bg-gradient-to-br from-violet-400 to-purple-500 text-white shadow-sm shadow-violet-500/25',
    track: 'bg-violet-100/80 dark:bg-violet-500/20',
    fill: 'bg-gradient-to-r from-violet-500 to-purple-500',
  },
  mint: {
    card: 'border-emerald-200/70 bg-gradient-to-br from-[#f1fbf5] via-white to-[#e8f3ec]/80 dark:border-emerald-400/20 dark:from-[#16261f] dark:via-[#16221d] dark:to-[#13201b]',
    hover: 'hover:border-emerald-300/90 hover:shadow-emerald-900/5 dark:hover:border-emerald-400/40 dark:hover:shadow-black/30',
    badge:
      'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm shadow-emerald-600/25',
    track: 'bg-emerald-100/80 dark:bg-emerald-500/20',
    fill: 'bg-gradient-to-r from-emerald-500 to-teal-500',
  },
};

export function MetricTile({
  title,
  value,
  subtitle,
  tone,
  icon,
  progressPct,
  action,
  onClick,
  className,
}: MetricTileProps) {
  const styles = TONE_STYLES[tone];
  const baseClass = `flex flex-col justify-between rounded-3xl border ${styles.card} p-4 sm:p-5 text-left shadow-[0_8px_28px_-8px_rgba(26,29,26,0.08)] dark:shadow-[0_10px_28px_-10px_rgba(0,0,0,0.45)] transition-all duration-200 motion-reduce:transition-none${className ? ` ${className}` : ''}`;

  const clampedProgress =
    progressPct !== undefined ? Math.max(0, Math.min(100, progressPct)) : undefined;

  const content = (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-[#94a89e]">
          {title}
        </span>
        <span
          className={`flex items-center justify-center w-9 h-9 rounded-2xl shrink-0 ${styles.badge}`}
          aria-hidden="true"
        >
          {icon}
        </span>
      </div>

      <div className="mt-3">
        <div className="font-display text-lg sm:text-xl font-bold leading-snug tracking-tight text-[#1a1d1a] tabular-nums dark:text-[#eef5f0]">
          {value}
        </div>
        {clampedProgress !== undefined && (
          <div
            aria-hidden="true"
            className={`mt-2 h-2 w-full overflow-hidden rounded-full ${styles.track}`}
          >
            <div
              className={`h-full rounded-full ${styles.fill} transition-all duration-500 motion-reduce:transition-none`}
              style={{ width: `${clampedProgress}%` }}
            />
          </div>
        )}
        {subtitle && <div className="mt-2 text-xs text-slate-600 tabular-nums dark:text-[#94a89e]">{subtitle}</div>}
      </div>

      {action && <div className="mt-3.5">{action}</div>}
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`${baseClass} ${styles.hover} w-full cursor-pointer hover:-translate-y-0.5 hover:shadow-lg active:scale-[0.99] motion-reduce:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0f1714]`}
      >
        {content}
      </button>
    );
  }

  return <div className={baseClass}>{content}</div>;
}
