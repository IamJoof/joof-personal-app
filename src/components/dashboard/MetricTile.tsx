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
    card: 'border-amber-200/70 bg-gradient-to-br from-[#fff8f2] via-white to-[#fef0e6]/70',
    hover: 'hover:border-amber-300/90 hover:shadow-amber-900/5',
    badge:
      'bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-sm shadow-orange-500/25',
    track: 'bg-amber-100/80',
    fill: 'bg-gradient-to-r from-amber-500 to-orange-500',
  },
  sky: {
    card: 'border-sky-200/70 bg-gradient-to-br from-[#f2f9fe] via-white to-[#e7f2fa]/70',
    hover: 'hover:border-sky-300/90 hover:shadow-sky-900/5',
    badge:
      'bg-gradient-to-br from-sky-400 to-cyan-500 text-white shadow-sm shadow-sky-500/25',
    track: 'bg-sky-100/90',
    fill: 'bg-gradient-to-r from-sky-400 to-cyan-500',
  },
  lavender: {
    card: 'border-violet-200/70 bg-gradient-to-br from-[#f9f6ff] via-white to-[#f1ecfa]/70',
    hover: 'hover:border-violet-300/90 hover:shadow-violet-900/5',
    badge:
      'bg-gradient-to-br from-violet-400 to-purple-500 text-white shadow-sm shadow-violet-500/25',
    track: 'bg-violet-100/80',
    fill: 'bg-gradient-to-r from-violet-500 to-purple-500',
  },
  mint: {
    card: 'border-emerald-200/70 bg-gradient-to-br from-[#f1fbf5] via-white to-[#e8f3ec]/80',
    hover: 'hover:border-emerald-300/90 hover:shadow-emerald-900/5',
    badge:
      'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm shadow-emerald-600/25',
    track: 'bg-emerald-100/80',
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
}: MetricTileProps) {
  const styles = TONE_STYLES[tone];
  const baseClass = `flex flex-col justify-between rounded-3xl border ${styles.card} p-4 sm:p-5 text-left shadow-[0_8px_28px_-8px_rgba(26,29,26,0.08)] transition-all duration-200 motion-reduce:transition-none`;

  const clampedProgress =
    progressPct !== undefined ? Math.max(0, Math.min(100, progressPct)) : undefined;

  const content = (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">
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
        <div className="text-lg sm:text-xl font-bold leading-snug tracking-tight text-[#1a1d1a] tabular-nums">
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
        {subtitle && <div className="mt-2 text-xs text-slate-600 tabular-nums">{subtitle}</div>}
      </div>

      {action && <div className="mt-3.5">{action}</div>}
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`${baseClass} ${styles.hover} w-full cursor-pointer hover:-translate-y-0.5 hover:shadow-lg active:scale-[0.99] motion-reduce:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2`}
      >
        {content}
      </button>
    );
  }

  return <div className={baseClass}>{content}</div>;
}
