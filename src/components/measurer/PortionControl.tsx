import { scaleNutritionByGrams } from '../../domain/nutrition';
import { calculateGramsFromPortion } from '../../domain/portion';
import type { FoodItem, ServingOption } from '../../types/food';

export interface PortionControlProps {
  food: FoodItem;
  servings: ServingOption[];
  selectedServing: ServingOption;
  onServingChange: (serving: ServingOption) => void;
  quantityInput: string;
  onQuantityChange: (val: string) => void;
  remainingCalories: number;
}

const GRAM_PRESETS = [50, 100, 150, 200] as const;
const HOUSEHOLD_PRESETS = [0.5, 1, 1.5, 2] as const;
const SLIDER_MIN = 10;
const SLIDER_MAX = 500;
const SLIDER_STEP = 5;

export function PortionControl({
  food,
  servings,
  selectedServing,
  onServingChange,
  quantityInput,
  onQuantityChange,
  remainingCalories,
}: PortionControlProps) {
  const trimmed = quantityInput.trim();
  const parsedQty = trimmed === '' ? Number.NaN : Number(trimmed);
  const effectiveQty = Number.isFinite(parsedQty) && parsedQty > 0 ? parsedQty : 0;
  const computedGrams = calculateGramsFromPortion(effectiveQty, selectedServing.grams);
  const isGramMode = selectedServing.label === 'g';

  const sliderValue = Math.min(
    SLIDER_MAX,
    Math.max(SLIDER_MIN, computedGrams > 0 ? computedGrams : SLIDER_MIN),
  );

  const scaled = scaleNutritionByGrams(food.per100g, computedGrams);
  const remainingAfterMeal = Math.max(0, remainingCalories - scaled.calories);

  return (
    <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-[#f6f7f5] p-4 dark:border-white/10 dark:bg-[#1c2b25]">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-900 dark:text-[#eef5f0]">{food.name}</p>
          <p className="mt-0.5 text-xs text-slate-500 tabular-nums dark:text-[#94a89e]">
            {Math.round(food.per100g.calories)} kcal per 100g
          </p>
        </div>

        {selectedServing.isEstimated && (
          <span
            title={`Estimated weight: ~${selectedServing.grams}g per ${selectedServing.label}`}
            className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-200/80 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-200"
          >
            <span>Estimated</span>
            <span className="text-amber-600 tabular-nums dark:text-amber-300">
              ~{selectedServing.grams}g / {selectedServing.label}
            </span>
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label
            htmlFor="portion-quantity-input"
            className="block text-[11px] font-medium text-slate-600 dark:text-[#c7d6ce]"
          >
            {isGramMode ? 'Portion (grams)' : `Quantity (${selectedServing.label})`}
          </label>
          <input
            id="portion-quantity-input"
            type="text"
            inputMode="decimal"
            aria-label="Portion quantity"
            value={quantityInput}
            onChange={(event) => onQuantityChange(event.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-right text-sm font-semibold text-slate-900 tabular-nums transition-colors motion-reduce:transition-none focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-white/15 dark:bg-[#16221d] dark:text-[#eef5f0]"
          />
        </div>

        <div>
          <label
            htmlFor="portion-unit-select"
            className="block text-[11px] font-medium text-slate-600 dark:text-[#c7d6ce]"
          >
            Unit
          </label>
          <select
            id="portion-unit-select"
            aria-label="Portion unit"
            value={selectedServing.id}
            onChange={(event) => {
              const next = servings.find((option) => option.id === event.target.value);
              if (next) {
                onServingChange(next);
              }
            }}
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-semibold text-slate-900 transition-colors motion-reduce:transition-none focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-white/15 dark:bg-[#16221d] dark:text-[#eef5f0]"
          >
            {servings.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label === 'g'
                  ? 'g (grams)'
                  : `${option.label} (${option.isEstimated ? '~' : ''}${option.grams}g)`}
              </option>
            ))}
          </select>
        </div>
      </div>

      {isGramMode ? (
        <>
          <div className="space-y-1.5">
            <input
              type="range"
              aria-label="Portion slider"
              min={SLIDER_MIN}
              max={SLIDER_MAX}
              step={SLIDER_STEP}
              value={sliderValue}
              onChange={(event) => onQuantityChange(event.target.value)}
              className="h-2 w-full cursor-pointer accent-emerald-600"
            />
            <div className="flex justify-between text-[11px] text-slate-400 tabular-nums dark:text-[#7c9287]">
              <span>{SLIDER_MIN}g</span>
              <span>{SLIDER_MAX}g</span>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            {GRAM_PRESETS.map((preset) => {
              const isActive = effectiveQty === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onQuantityChange(String(preset))}
                  className={`rounded-xl py-1.5 text-xs font-semibold tabular-nums transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                    isActive
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'border border-slate-200/80 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/50 dark:border-white/10 dark:bg-[#16221d] dark:text-[#c7d6ce] dark:hover:border-emerald-500/40 dark:hover:bg-emerald-500/10'
                  }`}
                >
                  {preset}g
                </button>
              );
            })}
          </div>
        </>
      ) : (
        <div className="space-y-2">
          <div className="grid grid-cols-4 gap-1.5">
            {HOUSEHOLD_PRESETS.map((preset) => {
              const isActive = effectiveQty === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onQuantityChange(String(preset))}
                  className={`rounded-xl py-1.5 text-xs font-semibold tabular-nums transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                    isActive
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'border border-slate-200/80 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/50 dark:border-white/10 dark:bg-[#16221d] dark:text-[#c7d6ce] dark:hover:border-emerald-500/40 dark:hover:bg-emerald-500/10'
                  }`}
                >
                  {preset}
                </button>
              );
            })}
          </div>

          <p className="text-right text-xs font-medium text-slate-500 tabular-nums dark:text-[#94a89e]">
            ≈ {computedGrams}g
          </p>
        </div>
      )}

      <div className="grid grid-cols-4 gap-2 md:grid-cols-2">
        <div className="rounded-2xl border border-amber-200/70 bg-gradient-to-b from-amber-50/75 to-white p-2.5 text-center shadow-sm dark:border-amber-400/20 dark:from-amber-950/35 dark:to-[#16221d]">
          <p className="text-[11px] font-medium text-amber-800 dark:text-amber-300">Calories</p>
          <p className="mt-0.5 text-sm font-bold text-slate-900 tabular-nums dark:text-[#eef5f0]">
            {scaled.calories} kcal
          </p>
        </div>
        <div className="rounded-2xl border border-emerald-200/70 bg-gradient-to-b from-emerald-50/75 to-white p-2.5 text-center shadow-sm dark:border-emerald-500/20 dark:from-emerald-950/35 dark:to-[#16221d]">
          <p className="text-[11px] font-medium text-emerald-800 dark:text-emerald-300">Protein</p>
          <p className="mt-0.5 text-sm font-bold text-emerald-700 tabular-nums dark:text-emerald-300">
            {scaled.protein}g
          </p>
        </div>
        <div className="rounded-2xl border border-orange-200/70 bg-gradient-to-b from-orange-50/70 to-white p-2.5 text-center shadow-sm dark:border-orange-400/20 dark:from-orange-950/30 dark:to-[#16221d]">
          <p className="text-[11px] font-medium text-orange-800 dark:text-orange-300">Carbs</p>
          <p className="mt-0.5 text-sm font-bold text-amber-700 tabular-nums dark:text-amber-300">{scaled.carbs}g</p>
        </div>
        <div className="rounded-2xl border border-sky-200/70 bg-gradient-to-b from-sky-50/75 to-white p-2.5 text-center shadow-sm dark:border-sky-400/20 dark:from-sky-950/35 dark:to-[#16221d]">
          <p className="text-[11px] font-medium text-sky-800 dark:text-sky-300">Fat</p>
          <p className="mt-0.5 text-sm font-bold text-sky-700 tabular-nums dark:text-sky-300">{scaled.fat}g</p>
        </div>
      </div>

      <div className="flex items-center justify-between rounded-xl border border-emerald-200/80 bg-gradient-to-r from-emerald-50/90 to-teal-50/70 px-3.5 py-2.5 text-xs dark:border-emerald-500/25 dark:from-emerald-950/50 dark:to-teal-950/40">
        <span className="font-medium text-emerald-900 dark:text-emerald-100">Remaining after meal</span>
        <span className="font-semibold text-emerald-950 tabular-nums dark:text-emerald-200">
          {remainingAfterMeal} kcal
        </span>
      </div>
    </div>
  );
}
