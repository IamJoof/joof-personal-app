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

  return (
    <section
      aria-label="Daily Nutrient Spotlight"
      className="space-y-3"
    >
      <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between">
        <h2 className="text-base font-semibold tracking-tight text-[#1a1d1a]">
          Daily Nutrient Spotlight
        </h2>
        <p className="text-xs sm:text-sm text-slate-500">{subtitle}</p>
      </div>

      <div className="rounded-2xl border border-slate-200/60 bg-white shadow-[0_6px_24px_-6px_rgba(26,29,26,0.06)]">
        <div className="grid grid-cols-1 md:grid-cols-2 divide-y divide-slate-100 md:divide-y-0 md:divide-x">
          <div className="p-5 sm:p-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              {focusMacro.label}
            </p>
            <p className="mt-2 text-2xl sm:text-[26px] font-bold tracking-tight text-[#30861f] tabular-nums">
              {focusMacro.remainingGrams > 0
                ? `${focusMacro.remainingGrams}g remaining`
                : 'Target Met'}
            </p>
            <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
              Daily Target - {focusMacro.completionPct}% ({focusMacro.consumedGrams}g /{' '}
              {focusMacro.targetGrams}g)
            </p>
          </div>

          <div className="p-5 sm:p-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Top Source Today
            </p>
            <p className="mt-2 truncate text-2xl sm:text-[26px] font-bold tracking-tight text-[#30861f]">
              {topSource ? topSource.name : 'No meals logged yet'}
            </p>
            <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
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
