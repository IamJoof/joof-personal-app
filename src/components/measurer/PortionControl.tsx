import { scaleNutritionByGrams } from '../../domain/nutrition';
import type { FoodItem } from '../../types/food';

export interface PortionControlProps {
  food: FoodItem;
  gramsInput: string;
  onGramsChange: (val: string) => void;
  remainingCalories: number;
}

const PORTION_PRESETS = [50, 100, 150, 200] as const;
const SLIDER_MIN = 10;
const SLIDER_MAX = 500;
const SLIDER_STEP = 5;

export function PortionControl({
  food,
  gramsInput,
  onGramsChange,
  remainingCalories,
}: PortionControlProps) {
  const trimmed = gramsInput.trim();
  const parsedGrams = trimmed === '' ? Number.NaN : Number(trimmed);
  const effectiveGrams = Number.isFinite(parsedGrams) && parsedGrams > 0 ? parsedGrams : 0;

  const sliderValue = Math.min(
    SLIDER_MAX,
    Math.max(SLIDER_MIN, effectiveGrams > 0 ? effectiveGrams : SLIDER_MIN),
  );

  const scaled = scaleNutritionByGrams(food.per100g, effectiveGrams);
  const remainingAfterMeal = Math.max(0, remainingCalories - scaled.calories);

  return (
    <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-[#f6f7f5] p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-900">{food.name}</p>
          <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
            {Math.round(food.per100g.calories)} kcal per 100g
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <input
            type="text"
            inputMode="decimal"
            aria-label="Portion in grams"
            value={gramsInput}
            onChange={(event) => onGramsChange(event.target.value)}
            className="w-20 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-right text-sm font-semibold text-slate-900 tabular-nums transition-colors motion-reduce:transition-none focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
          <span className="text-xs font-medium text-slate-500">g</span>
        </div>
      </div>

      <div className="space-y-1.5">
        <input
          type="range"
          aria-label="Portion slider"
          min={SLIDER_MIN}
          max={SLIDER_MAX}
          step={SLIDER_STEP}
          value={sliderValue}
          onChange={(event) => onGramsChange(event.target.value)}
          className="h-2 w-full cursor-pointer accent-emerald-600"
        />
        <div className="flex justify-between text-[11px] text-slate-400 tabular-nums">
          <span>{SLIDER_MIN}g</span>
          <span>{SLIDER_MAX}g</span>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-1.5">
        {PORTION_PRESETS.map((preset) => {
          const isActive = effectiveGrams === preset;
          return (
            <button
              key={preset}
              type="button"
              onClick={() => onGramsChange(String(preset))}
              className={`rounded-xl py-1.5 text-xs font-semibold tabular-nums transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                isActive
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'border border-slate-200/80 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/50'
              }`}
            >
              {preset}g
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-4 gap-2 rounded-2xl border border-slate-200/70 bg-white p-3 text-center shadow-sm md:grid-cols-2">
        <div>
          <p className="text-[11px] font-medium text-slate-500">Calories</p>
          <p className="mt-0.5 text-sm font-bold text-slate-900 tabular-nums">
            {scaled.calories} kcal
          </p>
        </div>
        <div>
          <p className="text-[11px] font-medium text-slate-500">Protein</p>
          <p className="mt-0.5 text-sm font-bold text-emerald-700 tabular-nums">
            {scaled.protein}g
          </p>
        </div>
        <div>
          <p className="text-[11px] font-medium text-slate-500">Carbs</p>
          <p className="mt-0.5 text-sm font-bold text-amber-700 tabular-nums">{scaled.carbs}g</p>
        </div>
        <div>
          <p className="text-[11px] font-medium text-slate-500">Fat</p>
          <p className="mt-0.5 text-sm font-bold text-sky-700 tabular-nums">{scaled.fat}g</p>
        </div>
      </div>

      <div className="flex items-center justify-between rounded-xl border border-emerald-200/70 bg-emerald-50/70 px-3.5 py-2.5 text-xs">
        <span className="font-medium text-emerald-900">Remaining after meal</span>
        <span className="font-semibold text-emerald-950 tabular-nums">
          {remainingAfterMeal} kcal
        </span>
      </div>
    </div>
  );
}
