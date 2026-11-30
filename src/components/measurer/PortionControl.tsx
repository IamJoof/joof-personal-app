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
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-[#faf9f6] p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-900">{food.name}</p>
          <p className="text-xs text-slate-500">
            {Math.round(food.per100g.calories)} kcal per 100g
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <input
            type="text"
            inputMode="decimal"
            aria-label="Portion in grams"
            value={gramsInput}
            onChange={(event) => onGramsChange(event.target.value)}
            className="w-20 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-right text-sm font-semibold text-slate-900 focus:border-slate-400 focus:outline-none"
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
          className="h-2 w-full cursor-pointer accent-slate-900"
        />
        <div className="flex justify-between text-[11px] text-slate-400">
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
              className={`rounded-xl py-1.5 text-xs font-semibold transition-colors ${
                isActive
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              {preset}g
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-4 gap-2 rounded-2xl bg-white p-2.5 text-center shadow-sm">
        <div>
          <p className="text-[11px] font-medium text-slate-500">Calories</p>
          <p className="mt-0.5 text-xs font-bold text-slate-900">{scaled.calories} kcal</p>
        </div>
        <div>
          <p className="text-[11px] font-medium text-slate-500">Protein</p>
          <p className="mt-0.5 text-xs font-bold text-emerald-700">{scaled.protein}g</p>
        </div>
        <div>
          <p className="text-[11px] font-medium text-slate-500">Carbs</p>
          <p className="mt-0.5 text-xs font-bold text-amber-700">{scaled.carbs}g</p>
        </div>
        <div>
          <p className="text-[11px] font-medium text-slate-500">Fat</p>
          <p className="mt-0.5 text-xs font-bold text-rose-700">{scaled.fat}g</p>
        </div>
      </div>

      <div className="flex items-center justify-between rounded-xl bg-white/80 px-3 py-2 text-xs">
        <span className="font-medium text-slate-600">Remaining after meal</span>
        <span className="font-semibold text-slate-900">{remainingAfterMeal} kcal</span>
      </div>
    </div>
  );
}
