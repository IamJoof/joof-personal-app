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
  accentText: string;
  cardClass: string;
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
      trackColor: '#d1fae5',
      accentText: 'text-emerald-700',
      cardClass: 'border-emerald-200/70 bg-gradient-to-b from-emerald-50/60 to-white',
    },
    {
      key: 'carbs',
      label: 'Carbs',
      consumedGrams: consumed.carbs,
      targetGrams: carbsTarget,
      pct: computeCompletionPct(consumed.carbs, carbsTarget),
      ringColor: '#f59e0b',
      trackColor: '#fef3c7',
      accentText: 'text-amber-700',
      cardClass: 'border-amber-200/70 bg-gradient-to-b from-amber-50/60 to-white',
    },
    {
      key: 'fat',
      label: 'Fat',
      consumedGrams: consumed.fat,
      targetGrams: fatTarget,
      pct: computeCompletionPct(consumed.fat, fatTarget),
      ringColor: '#0ea5e9',
      trackColor: '#e0f2fe',
      accentText: 'text-sky-700',
      cardClass: 'border-sky-200/70 bg-gradient-to-b from-sky-50/60 to-white',
    },
  ];

  return (
    <section
      aria-label="Macronutrient Completion"
      className="space-y-4 rounded-3xl border border-emerald-200/60 bg-white/95 p-5 shadow-[0_8px_28px_-8px_rgba(26,29,26,0.08)]"
    >
      <div>
        <h2 className="text-base font-semibold text-slate-900">Today&apos;s Macronutrients</h2>
        <p className="mt-0.5 text-xs text-slate-500">30% Protein · 40% Carbs · 30% Fat split</p>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {macros.map((macro) => {
          const clampedPct = Math.min(100, macro.pct);
          const strokeDashoffset =
            RING_CIRCUMFERENCE - (clampedPct / 100) * RING_CIRCUMFERENCE;

          return (
            <div
              key={macro.key}
              className={`flex flex-col items-center rounded-2xl border p-3 text-center shadow-sm ${macro.cardClass}`}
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
                    className="transition-all duration-300 motion-reduce:transition-none"
                  />
                </svg>
                <span className={`absolute text-xs font-bold tabular-nums ${macro.accentText}`}>
                  {macro.pct}%
                </span>
              </div>

              <p className="mt-2.5 text-xs font-semibold text-slate-900">{macro.label}</p>
              <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                {macro.consumedGrams}g / {macro.targetGrams}g
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
