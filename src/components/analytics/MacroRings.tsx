import type { NutritionTotals } from '../../types/food';

export interface MacroRingsProps {
  consumed: NutritionTotals;
  targetCalories: number;
}

interface MacroConfig {
  key: 'protein' | 'carbs' | 'fat';
  label: string;
  consumedGrams: number;
  targetGrams: number;
  pct: number;
  ringColor: string;
  trackColor: string;
}

const RING_RADIUS = 28;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function computeTargetGrams(
  targetCalories: number,
  calorieShare: number,
  kcalPerGram: number,
): number {
  if (!Number.isFinite(targetCalories) || targetCalories <= 0) {
    return 0;
  }
  return Math.round((targetCalories * calorieShare) / kcalPerGram);
}

function computeCompletionPct(consumed: number, target: number): number {
  if (!Number.isFinite(target) || target <= 0) {
    return 0;
  }
  const safeConsumed = Number.isFinite(consumed) && consumed > 0 ? consumed : 0;
  return Math.round((safeConsumed / target) * 100);
}

export function MacroRings({ consumed, targetCalories }: MacroRingsProps) {
  const proteinTarget = computeTargetGrams(targetCalories, 0.3, 4);
  const carbsTarget = computeTargetGrams(targetCalories, 0.4, 4);
  const fatTarget = computeTargetGrams(targetCalories, 0.3, 9);

  const macros: MacroConfig[] = [
    {
      key: 'protein',
      label: 'Protein',
      consumedGrams: consumed.protein,
      targetGrams: proteinTarget,
      pct: computeCompletionPct(consumed.protein, proteinTarget),
      ringColor: '#10b981',
      trackColor: '#e8f3ec',
    },
    {
      key: 'carbs',
      label: 'Carbs',
      consumedGrams: consumed.carbs,
      targetGrams: carbsTarget,
      pct: computeCompletionPct(consumed.carbs, carbsTarget),
      ringColor: '#3b82f6',
      trackColor: '#e7f2fa',
    },
    {
      key: 'fat',
      label: 'Fat',
      consumedGrams: consumed.fat,
      targetGrams: fatTarget,
      pct: computeCompletionPct(consumed.fat, fatTarget),
      ringColor: '#f59e0b',
      trackColor: '#fdf0e6',
    },
  ];

  return (
    <section
      aria-label="Macronutrient Completion"
      className="rounded-3xl border border-slate-200/70 bg-white p-4 shadow-sm space-y-3"
    >
      <div>
        <h2 className="text-sm font-semibold text-slate-900">Today&apos;s Macronutrients</h2>
        <p className="text-xs text-slate-500">30% Protein · 40% Carbs · 30% Fat split</p>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {macros.map((macro) => {
          const clampedPct = Math.min(100, macro.pct);
          const strokeDashoffset =
            RING_CIRCUMFERENCE - (clampedPct / 100) * RING_CIRCUMFERENCE;

          return (
            <div
              key={macro.key}
              className="flex flex-col items-center rounded-2xl bg-[#faf9f6] p-3 text-center"
            >
              <div className="relative flex h-16 w-16 items-center justify-center">
                <svg className="h-16 w-16 -rotate-90" viewBox="0 0 68 68" aria-hidden="true">
                  <circle
                    cx="34"
                    cy="34"
                    r={RING_RADIUS}
                    fill="none"
                    stroke={macro.trackColor}
                    strokeWidth="6"
                  />
                  <circle
                    cx="34"
                    cy="34"
                    r={RING_RADIUS}
                    fill="none"
                    stroke={macro.ringColor}
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={RING_CIRCUMFERENCE}
                    strokeDashoffset={strokeDashoffset}
                  />
                </svg>
                <span className="absolute text-xs font-semibold text-slate-900">
                  {macro.pct}%
                </span>
              </div>

              <p className="mt-2 text-xs font-semibold text-slate-900">{macro.label}</p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {macro.consumedGrams}g / {macro.targetGrams}g
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
