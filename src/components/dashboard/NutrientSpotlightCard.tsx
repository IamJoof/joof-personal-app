import { Award, Sparkles, Target } from 'lucide-react';
import type { DailySpotlight } from '../../domain/nutrition';

interface NutrientSpotlightCardProps {
  spotlight: DailySpotlight;
}

export function NutrientSpotlightCard({ spotlight }: NutrientSpotlightCardProps) {
  const { hasEntries, focusMacro, topSource } = spotlight;

  const subtitle = !hasEntries
    ? 'Log your first meal to unlock daily nutrition insights'
    : focusMacro.remainingGrams === 0
      ? 'All daily macro targets met'
      : `Primary Focus: ${focusMacro.label}`;

  const clampedPct = Math.max(0, Math.min(100, focusMacro.completionPct));

  return (
    <section
      aria-label="Daily Nutrient Spotlight"
      className="space-y-3"
    >
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <h2 className="text-base font-semibold tracking-tight text-[#1a1d1a] dark:text-[#eef5f0]">
            Daily Nutrient Spotlight
          </h2>
        </div>
        <p className="inline-flex items-center self-start sm:self-auto rounded-full bg-emerald-50/90 px-3 py-0.5 text-xs font-medium text-emerald-800 ring-1 ring-emerald-200/70 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/25">
          {subtitle}
        </p>
      </div>

      <div className="overflow-hidden rounded-3xl border border-emerald-200/70 bg-gradient-to-br from-[#f2fbf5] via-white to-[#eef8f2]/70 shadow-[0_8px_28px_-8px_rgba(26,29,26,0.08)] dark:border-emerald-500/20 dark:from-[#15251e] dark:via-[#16221d] dark:to-[#13201b] dark:shadow-[0_10px_28px_-10px_rgba(0,0,0,0.45)]">
        <div className="grid grid-cols-1 md:grid-cols-2 divide-y divide-emerald-100/80 dark:divide-emerald-500/15 md:divide-y-0 md:divide-x">
          <div className="p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-[#94a89e]">
                {focusMacro.label}
              </p>
              <span
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm shadow-emerald-600/20"
                aria-hidden="true"
              >
                <Target className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-2xl sm:text-[26px] font-bold tracking-tight text-[#257217] tabular-nums dark:text-emerald-300">
              {focusMacro.remainingGrams > 0
                ? `${focusMacro.remainingGrams}g remaining`
                : 'Target Met'}
            </p>
            <div
              aria-hidden="true"
              className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-emerald-100/90 dark:bg-emerald-500/20"
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-500 motion-reduce:transition-none"
                style={{ width: `${clampedPct}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-slate-600 tabular-nums dark:text-[#94a89e]">
              Daily Target - {focusMacro.completionPct}% ({focusMacro.consumedGrams}g /{' '}
              {focusMacro.targetGrams}g)
            </p>
          </div>

          <div className="p-5 sm:p-6 bg-gradient-to-br from-white/60 to-amber-50/40 dark:from-[#16221d] dark:to-amber-950/20">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-[#94a89e]">
                Top Source Today
              </p>
              <span
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-sm shadow-orange-500/20"
                aria-hidden="true"
              >
                <Award className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 truncate text-2xl sm:text-[26px] font-bold tracking-tight text-[#257217] dark:text-emerald-300">
              {topSource ? topSource.name : 'No meals logged yet'}
            </p>
            <p className="mt-2 text-xs text-slate-600 tabular-nums dark:text-[#94a89e]">
              {topSource
                ? `${topSource.calories} kcal · ${topSource.protein}g protein`
                : 'Add a food below to track your top contributor'}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
