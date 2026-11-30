import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { rescaleLoggedFoodByGrams } from '../../domain/nutrition';
import {
  calculateGramsFromPortion,
  formatPortionSummary,
  GRAM_SERVING,
  resolveLoggedPortion,
} from '../../domain/portion';
import type { LoggedFoodItem, LoggedPortion, ServingOption } from '../../types/food';

const GRAM_PRESETS = [50, 100, 150, 200] as const;
const HOUSEHOLD_PRESETS = [0.5, 1, 1.5, 2] as const;
const MAX_GRAMS = 10000;

interface EditMealItemModalProps {
  item: LoggedFoodItem;
  mealLabel: string;
  onConfirm: (newGrams: number, newPortion: LoggedPortion) => void;
  onClose: () => void;
}

export function EditMealItemModal({
  item,
  mealLabel,
  onConfirm,
  onClose,
}: EditMealItemModalProps) {
  const initialPortion = resolveLoggedPortion(item);
  const hasHouseholdUnit = initialPortion.unitLabel !== 'g';

  const unitOptions: ServingOption[] = hasHouseholdUnit
    ? [
        {
          id: initialPortion.unitLabel,
          label: initialPortion.unitLabel,
          grams: initialPortion.gramsPerUnit,
          isEstimated: initialPortion.isEstimated,
        },
        GRAM_SERVING,
      ]
    : [GRAM_SERVING];

  const [selectedUnitId, setSelectedUnitId] = useState<string>(unitOptions[0].id);
  const [quantityInput, setQuantityInput] = useState<string>(String(initialPortion.quantity));
  const [isConfirming, setIsConfirming] = useState<boolean>(false);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const activeServing =
    unitOptions.find((option) => option.id === selectedUnitId) ?? unitOptions[0];
  const isGramMode = activeServing.label === 'g';

  const trimmed = quantityInput.trim();
  const parsedQty = trimmed === '' ? Number.NaN : Number(trimmed);
  const computedGrams = calculateGramsFromPortion(parsedQty, activeServing.grams);

  const hasChanged =
    computedGrams !== item.grams || activeServing.label !== initialPortion.unitLabel;

  const isValidPortion =
    trimmed !== '' &&
    Number.isFinite(parsedQty) &&
    parsedQty > 0 &&
    computedGrams > 0 &&
    computedGrams <= MAX_GRAMS &&
    hasChanged;

  const nextPortion: LoggedPortion = {
    quantity: Number.isFinite(parsedQty) && parsedQty > 0 ? parsedQty : initialPortion.quantity,
    unitLabel: activeServing.label,
    gramsPerUnit: activeServing.grams,
    isEstimated: activeServing.isEstimated,
  };

  const preview: LoggedFoodItem | null =
    computedGrams > 0 && computedGrams <= MAX_GRAMS
      ? {
          ...rescaleLoggedFoodByGrams(item, computedGrams),
          portion: nextPortion,
        }
      : null;

  const handleUnitChange = (nextUnitId: string) => {
    setSelectedUnitId(nextUnitId);
    if (nextUnitId === GRAM_SERVING.id) {
      setQuantityInput(String(computedGrams > 0 ? computedGrams : item.grams));
    } else {
      setQuantityInput(String(initialPortion.quantity));
    }
  };

  return (
    <div className="animate-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 px-4 backdrop-blur-sm dark:bg-black/70">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-meal-item-title"
        className="animate-modal-panel w-full max-w-sm rounded-3xl border border-emerald-200/70 bg-white p-5 sm:p-6 shadow-2xl space-y-4 dark:border-emerald-500/25 dark:bg-[#16221d]"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="edit-meal-item-title"
              className="truncate text-base font-semibold tracking-tight text-slate-900 dark:text-[#eef5f0]"
            >
              Edit {item.name}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 tabular-nums dark:text-[#94a89e]">
              {mealLabel} · Current: {formatPortionSummary(item)} ({item.nutrition.calories} kcal)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Cancel edit ${item.name}`}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:text-[#7c9287] dark:hover:bg-white/10 dark:hover:text-[#eef5f0]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {!isConfirming ? (
          <div className="space-y-4">
            <div className={hasHouseholdUnit ? 'grid grid-cols-2 gap-2.5' : ''}>
              <div>
                <label
                  htmlFor="edit-meal-quantity-input"
                  className="block text-xs font-medium text-slate-700 dark:text-[#c7d6ce]"
                >
                  {isGramMode ? 'Portion (grams)' : `Quantity (${activeServing.label})`}
                </label>
                <input
                  id="edit-meal-quantity-input"
                  type="number"
                  min={isGramMode ? 1 : 0.1}
                  max={MAX_GRAMS}
                  step="any"
                  value={quantityInput}
                  onChange={(event) => setQuantityInput(event.target.value)}
                  aria-label={
                    isGramMode
                      ? `Edit grams for ${item.name}`
                      : `Edit portion quantity for ${item.name}`
                  }
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#f6f7f5] px-3 py-2 text-sm font-semibold text-slate-900 tabular-nums focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-white/15 dark:bg-[#1c2b25] dark:text-[#eef5f0] dark:focus:bg-[#21332c]"
                />
              </div>

              {hasHouseholdUnit && (
                <div>
                  <label
                    htmlFor="edit-meal-unit-select"
                    className="block text-xs font-medium text-slate-700 dark:text-[#c7d6ce]"
                  >
                    Unit
                  </label>
                  <select
                    id="edit-meal-unit-select"
                    aria-label="Edit portion unit"
                    value={activeServing.id}
                    onChange={(event) => handleUnitChange(event.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#f6f7f5] px-3 py-2 text-sm font-semibold text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-white/15 dark:bg-[#1c2b25] dark:text-[#eef5f0] dark:focus:bg-[#21332c]"
                  >
                    {unitOptions.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.label === 'g'
                          ? 'g (grams)'
                          : `${option.label} (${option.isEstimated ? '~' : ''}${option.grams}g)`}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {isGramMode
                ? GRAM_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setQuantityInput(String(preset))}
                      className={`flex-1 rounded-xl border px-2.5 py-1.5 text-xs font-medium tabular-nums transition-colors motion-reduce:transition-none ${
                        parsedQty === preset
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/50 dark:border-white/10 dark:bg-[#1c2b25] dark:text-[#c7d6ce] dark:hover:border-emerald-500/40 dark:hover:bg-emerald-500/10'
                      }`}
                    >
                      {preset}g
                    </button>
                  ))
                : HOUSEHOLD_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setQuantityInput(String(preset))}
                      className={`flex-1 rounded-xl border px-2.5 py-1.5 text-xs font-medium tabular-nums transition-colors motion-reduce:transition-none ${
                        parsedQty === preset
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/50 dark:border-white/10 dark:bg-[#1c2b25] dark:text-[#c7d6ce] dark:hover:border-emerald-500/40 dark:hover:bg-emerald-500/10'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
            </div>

            {preview && (
              <div className="rounded-2xl border border-slate-200/70 bg-[#f6f7f5] p-3 text-xs dark:border-white/10 dark:bg-[#1c2b25]">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-slate-600 dark:text-[#94a89e]">
                    Updated nutrition{!isGramMode ? ` (≈ ${computedGrams}g)` : ''}
                  </span>
                  <span className="font-bold text-slate-900 tabular-nums dark:text-[#eef5f0]">
                    {preview.nutrition.calories} kcal
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-500 tabular-nums dark:text-[#94a89e]">
                  P {preview.nutrition.protein}g · C {preview.nutrition.carbs}g · F{' '}
                  {preview.nutrition.fat}g
                </p>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-200 transition-colors motion-reduce:transition-none dark:bg-white/10 dark:text-[#c7d6ce] dark:hover:bg-white/15"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!isValidPortion}
                onClick={() => setIsConfirming(true)}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors motion-reduce:transition-none disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              >
                Review Change
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/75 p-4 text-center space-y-1.5 dark:border-emerald-500/30 dark:bg-emerald-950/40">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                Confirm Portion Change
              </p>
              <p className="text-sm font-semibold text-emerald-950 tabular-nums dark:text-emerald-100">
                Apply change: {formatPortionSummary(item)} ({item.nutrition.calories} kcal) →{' '}
                {preview ? formatPortionSummary(preview) : formatPortionSummary(item)} (
                {preview?.nutrition.calories ?? item.nutrition.calories} kcal)?
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsConfirming(false)}
                className="rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-200 transition-colors motion-reduce:transition-none dark:bg-white/10 dark:text-[#c7d6ce] dark:hover:bg-white/15"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => {
                  onConfirm(computedGrams, nextPortion);
                  onClose();
                }}
                aria-label={`Confirm update ${item.name}`}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              >
                Confirm Update
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
