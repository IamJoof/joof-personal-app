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

const TONE_CLASSES: Record<MetricTileTone, string> = {
  peach: 'bg-pastel-peach border-orange-200/60',
  sky: 'bg-pastel-sky border-sky-200/60',
  lavender: 'bg-pastel-lavender border-purple-200/60',
  mint: 'bg-pastel-sage border-emerald-200/60',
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
  const baseClass = `flex flex-col justify-between rounded-3xl border p-4 text-left shadow-sm transition-transform ${TONE_CLASSES[tone]}`;

  const content = (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
          {title}
        </span>
        <span className="text-slate-700" aria-hidden="true">
          {icon}
        </span>
      </div>

      <div className="mt-2">
        <div className="text-lg font-bold leading-tight text-slate-900">{value}</div>
        {subtitle && <div className="mt-1 text-xs text-slate-600">{subtitle}</div>}
      </div>

      {action && <div className="mt-3">{action}</div>}
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`${baseClass} w-full cursor-pointer hover:brightness-[0.98] active:scale-[0.99]`}
      >
        {content}
      </button>
    );
  }

  return <div className={baseClass}>{content}</div>;
}
