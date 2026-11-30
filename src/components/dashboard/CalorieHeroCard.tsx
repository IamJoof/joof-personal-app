import { Flame } from 'lucide-react';
import { calculateMacroTargets, clampNonNegative } from '../../domain/nutrition';
import type { NutritionTotals } from '../../types/food';

interface CalorieHeroCardProps {
  consumed: NutritionTotals;
  targetCalories: number;
  remainingCalories: number;
}

const RING_RADIUS = 56;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function CalorieHeroCard({
  consumed,
  targetCalories,
  remainingCalories,
}: CalorieHeroCardProps) {
  const safeTarget = clampNonNegative(targetCalories);
  const safeConsumedCalories = clampNonNegative(consumed.calories);
  const targets = calculateMacroTargets(safeTarget);

  const rawPct =
    safeTarget > 0 ? Math.round((safeConsumedCalories / safeTarget) * 100) : 0;
  const ringPct = Math.min(100, rawPct);
  const isOverBudget = safeTarget > 0 && safeConsumedCalories > safeTarget;
  const strokeDashoffset = RING_CIRCUMFERENCE - (ringPct / 100) * RING_CIRCUMFERENCE;

  const macros = [
    {
      key: 'protein',
      label: 'Protein',
      shortCode: 'P',
      value: clampNonNegative(consumed.protein),
      target: targets.protein,
      trackClass: 'bg-emerald-100 dark:bg-emerald-500/20',
      fillClass: 'bg-emerald-500',
      pillClass: 'text-emerald-700 dark:text-emerald-300',
    },
    {
      key: 'carbs',
      label: 'Carbs',
      shortCode: 'C',
      value: clampNonNegative(consumed.carbs),
      target: targets.carbs,
      trackClass: 'bg-amber-100 dark:bg-amber-500/20',
      fillClass: 'bg-amber-500',
      pillClass: 'text-amber-700 dark:text-amber-300',
    },
    {
      key: 'fat',
      label: 'Fat',
      shortCode: 'F',
      value: clampNonNegative(consumed.fat),
      target: targets.fat,
      trackClass: 'bg-sky-100 dark:bg-sky-500/20',
      fillClass: 'bg-sky-500',
      pillClass: 'text-sky-700 dark:text-sky-300',
    },
  ] as const;

  return (
    <div className="rounded-3xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/90 via-[#f2fbf5] to-teal-50/75 p-4 sm:p-5 shadow-[0_10px_30px_-10px_rgba(16,185,129,0.16)] dark:border-emerald-500/25 dark:from-[#152821] dark:via-[#16221d] dark:to-[#12221c] dark:shadow-[0_12px_32px_-10px_rgba(0,0,0,0.5)]">
      <div className="flex flex-col sm:flex-row sm:items-center gap-5">
        <div className="relative flex items-center justify-center w-[140px] h-[140px] shrink-0 mx-auto sm:mx-0">
          <svg
            viewBox="0 0 140 140"
            className="w-full h-full -rotate-90"
            aria-hidden="true"
          >
            <circle
              cx="70"
              cy="70"
              r={RING_RADIUS}
              fill="none"
              strokeWidth={12}
              className={
                isOverBudget
                  ? 'stroke-rose-100 dark:stroke-rose-500/20'
                  : 'stroke-emerald-100 dark:stroke-emerald-500/20'
              }
            />
            <circle
              cx="70"
              cy="70"
              r={RING_RADIUS}
              fill="none"
              strokeWidth={12}
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={strokeDashoffset}
              className={`${
                isOverBudget ? 'stroke-rose-500' : 'stroke-emerald-500'
              } transition-all duration-500 ease-out motion-reduce:transition-none`}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span
              className={`font-display text-2xl font-extrabold tracking-tight tabular-nums ${
                isOverBudget ? 'text-rose-600 dark:text-rose-400' : 'text-[#1a1d1a] dark:text-[#eef5f0]'
              }`}
            >
              {rawPct}%
            </span>
            <span className="text-[11px] font-medium text-slate-500 dark:text-[#94a89e]">of goal</span>
          </div>
        </div>

        <div className="flex-1 min-w-0 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-800/80 dark:text-emerald-300/90">
              Calories
            </span>
            <span
              className={`flex items-center justify-center w-9 h-9 rounded-2xl shrink-0 text-white shadow-sm ${
                isOverBudget
                  ? 'bg-gradient-to-br from-rose-400 to-rose-600 shadow-rose-500/25'
                  : 'bg-gradient-to-br from-emerald-500 to-teal-600 shadow-emerald-600/25'
              }`}
              aria-hidden="true"
            >
              <Flame className="w-4 h-4" />
            </span>
          </div>

          <div className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1a1d1a] tabular-nums dark:text-[#eef5f0]">
            Remaining: {remainingCalories} kcal
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium text-slate-600 tabular-nums dark:text-[#94a89e]">
              {consumed.calories} / {targetCalories} kcal
            </span>
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                isOverBudget
                  ? 'bg-rose-100/90 text-rose-700 ring-1 ring-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/30'
                  : 'bg-emerald-100/90 text-emerald-800 ring-1 ring-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/30'
              }`}
            >
              {isOverBudget
                ? `+${safeConsumedCalories - safeTarget} kcal over`
                : `${rawPct}% of daily target`}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 border-t border-emerald-200/70 pt-4 dark:border-emerald-500/15">
        {macros.map((macro) => {
          const pct =
            macro.target > 0
              ? Math.min(100, Math.round((macro.value / macro.target) * 100))
              : 0;

          return (
            <div key={macro.key} className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-600 dark:text-[#94a89e]">{macro.label}</span>
                <div className="tabular-nums">
                  <span className={`font-semibold ${macro.pillClass}`}>
                    {macro.shortCode} {macro.value}g
                  </span>{' '}
                  <span className="text-slate-400 dark:text-[#7c9287]">/ {macro.target}g</span>
                </div>
              </div>
              <div
                role="progressbar"
                aria-label={`${macro.label} progress`}
                aria-valuenow={pct}
                aria-valuemin={0}
                aria-valuemax={100}
                className={`h-1.5 w-full overflow-hidden rounded-full ${macro.trackClass}`}
              >
                <div
                  className={`h-full rounded-full ${macro.fillClass} transition-all duration-500 ease-out motion-reduce:transition-none`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
