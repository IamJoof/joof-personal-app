import type { ReactNode } from 'react';

export type MetricTileTone = 'peach' | 'sky' | 'lavender' | 'mint';

interface MetricTileProps {
  title: string;
  value: ReactNode;
  subtitle?: ReactNode;
  tone: MetricTileTone;
  icon: ReactNode;
  action?: ReactNode;
  onClick?: () => void;
}

const ICON_BADGE_CLASSES: Record<MetricTileTone, string> = {
  peach: 'bg-amber-50 text-amber-600 ring-1 ring-amber-200/70',
  sky: 'bg-sky-50 text-sky-600 ring-1 ring-sky-200/70',
  lavender: 'bg-violet-50 text-violet-600 ring-1 ring-violet-200/70',
  mint: 'bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/70',
};

export function MetricTile({
  title,
  value,
  subtitle,
  tone,
  icon,
  action,
  onClick,
}: MetricTileProps) {
  const baseClass =
    'flex flex-col justify-between rounded-2xl border border-slate-200/60 bg-white p-4 sm:p-5 text-left shadow-[0_6px_24px_-6px_rgba(26,29,26,0.06)] transition-all motion-reduce:transition-none';

  const content = (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          {title}
        </span>
        <span
          className={`flex items-center justify-center w-8 h-8 rounded-xl shrink-0 ${ICON_BADGE_CLASSES[tone]}`}
          aria-hidden="true"
        >
          {icon}
        </span>
      </div>

      <div className="mt-3">
        <div className="text-lg sm:text-xl font-bold leading-snug tracking-tight text-[#1a1d1a] tabular-nums">
          {value}
        </div>
        {subtitle && <div className="mt-1.5 text-xs text-slate-500 tabular-nums">{subtitle}</div>}
      </div>

      {action && <div className="mt-3.5">{action}</div>}
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`${baseClass} w-full cursor-pointer hover:border-slate-300 hover:shadow-md active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2`}
      >
        {content}
      </button>
    );
  }

  return <div className={baseClass}>{content}</div>;
}
