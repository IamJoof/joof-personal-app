import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { rescaleLoggedFoodByGrams } from '../../domain/nutrition';
import type { LoggedFoodItem } from '../../types/food';

const GRAM_PRESETS = [50, 100, 150, 200] as const;
const MAX_GRAMS = 10000;

interface EditMealItemModalProps {
  item: LoggedFoodItem;
  mealLabel: string;
  onConfirm: (newGrams: number) => void;
  onClose: () => void;
}

export function EditMealItemModal({
  item,
  mealLabel,
  onConfirm,
  onClose,
}: EditMealItemModalProps) {
  const [gramsInput, setGramsInput] = useState<string>(String(item.grams));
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

  const parsedGrams = Number(gramsInput);
  const isValidGrams =
    gramsInput.trim() !== '' &&
    Number.isFinite(parsedGrams) &&
    parsedGrams > 0 &&
    parsedGrams <= MAX_GRAMS &&
    parsedGrams !== item.grams;

  const preview =
    Number.isFinite(parsedGrams) && parsedGrams > 0 && parsedGrams <= MAX_GRAMS
      ? rescaleLoggedFoodByGrams(item, parsedGrams)
      : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 px-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-meal-item-title"
        className="w-full max-w-sm rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-2xl space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="edit-meal-item-title"
              className="truncate text-base font-semibold tracking-tight text-slate-900"
            >
              Edit {item.name}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
              {mealLabel} · Current: {item.grams}g ({item.nutrition.calories} kcal)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Cancel edit ${item.name}`}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {!isConfirming ? (
          <div className="space-y-4">
            <div>
              <label
                htmlFor="edit-meal-grams-input"
                className="block text-xs font-medium text-slate-700"
              >
                Portion (grams)
              </label>
              <input
                id="edit-meal-grams-input"
                type="number"
                min={1}
                max={MAX_GRAMS}
                step="any"
                value={gramsInput}
                onChange={(event) => setGramsInput(event.target.value)}
                aria-label={`Edit grams for ${item.name}`}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#f6f7f5] px-3 py-2 text-sm font-semibold text-slate-900 tabular-nums focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {GRAM_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setGramsInput(String(preset))}
                  className={`flex-1 rounded-xl border px-2.5 py-1.5 text-xs font-medium tabular-nums transition-colors motion-reduce:transition-none ${
                    parsedGrams === preset
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/50'
                  }`}
                >
                  {preset}g
                </button>
              ))}
            </div>

            {preview && (
              <div className="rounded-2xl border border-slate-200/70 bg-[#f6f7f5] p-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-slate-600">Updated nutrition</span>
                  <span className="font-bold text-slate-900 tabular-nums">
                    {preview.nutrition.calories} kcal
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
                  P {preview.nutrition.protein}g · C {preview.nutrition.carbs}g · F{' '}
                  {preview.nutrition.fat}g
                </p>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-200 transition-colors motion-reduce:transition-none"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!isValidGrams}
                onClick={() => setIsConfirming(true)}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors motion-reduce:transition-none disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              >
                Review Change
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/75 p-4 text-center space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700">
                Confirm Portion Change
              </p>
              <p className="text-sm font-semibold text-emerald-950 tabular-nums">
                Apply change: {item.grams}g ({item.nutrition.calories} kcal) → {parsedGrams}g (
                {preview?.nutrition.calories ?? item.nutrition.calories} kcal)?
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsConfirming(false)}
                className="rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-200 transition-colors motion-reduce:transition-none"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => {
                  onConfirm(parsedGrams);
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
