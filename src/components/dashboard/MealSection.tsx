import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { rescaleLoggedFoodByGrams, sumMealNutrition } from '../../domain/nutrition';
import type { LoggedFoodItem } from '../../types/food';
import type { MealType } from '../../types/health';

const MEAL_LABELS: Record<MealType, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Dinner',
  snacks: 'Snacks',
};

const GRAM_PRESETS = [50, 100, 150, 200] as const;

interface MealSectionProps {
  meal: MealType;
  items: LoggedFoodItem[];
  onAdd: (meal: MealType) => void;
  onUpdate: (meal: MealType, itemId: string, newGrams: number) => void;
  onRemove: (meal: MealType, itemId: string) => void;
}

export function MealSection({ meal, items, onAdd, onUpdate, onRemove }: MealSectionProps) {
  const [confirmingItemId, setConfirmingItemId] = useState<string | null>(null);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [gramsInput, setGramsInput] = useState<string>('');
  const [isConfirmingUpdate, setIsConfirmingUpdate] = useState<boolean>(false);

  const label = MEAL_LABELS[meal];
  const totals = sumMealNutrition(items);

  const closeEdit = () => {
    setEditingItemId(null);
    setGramsInput('');
    setIsConfirmingUpdate(false);
  };

  const openEdit = (item: LoggedFoodItem) => {
    setConfirmingItemId(null);
    setEditingItemId(item.id);
    setGramsInput(String(item.grams));
    setIsConfirmingUpdate(false);
  };

  const openRemoveConfirm = (itemId: string) => {
    closeEdit();
    setConfirmingItemId(itemId);
  };

  return (
    <section className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <h2 className="text-base font-semibold tracking-tight text-slate-900">{label}</h2>
          <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 tabular-nums">
            {totals.calories} kcal
          </span>
        </div>

        <button
          type="button"
          onClick={() => onAdd(meal)}
          className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200/70 hover:bg-emerald-100 transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Add</span>
        </button>
      </div>

      {items.length > 0 ? (
        <ul className="mt-3.5 divide-y divide-slate-100 border-t border-slate-100 pt-2">
          {items.map((item) => {
            const isEditing = editingItemId === item.id;
            const parsedGrams = Number(gramsInput);
            const isValidGrams =
              gramsInput.trim() !== '' &&
              Number.isFinite(parsedGrams) &&
              parsedGrams > 0 &&
              parsedGrams <= 10000 &&
              parsedGrams !== item.grams;
            const preview =
              isEditing && Number.isFinite(parsedGrams) && parsedGrams > 0
                ? rescaleLoggedFoodByGrams(item, parsedGrams)
                : null;

            return (
              <li key={item.id} className="py-2.5 first:pt-1 last:pb-0">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">{item.name}</p>
                    <p className="text-xs text-slate-500 tabular-nums">
                      {item.grams}g · {item.nutrition.calories} kcal
                    </p>
                  </div>

                  {confirmingItemId === item.id ? (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          onRemove(meal, item.id);
                          setConfirmingItemId(null);
                        }}
                        aria-label={`Confirm remove ${item.name}`}
                        className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700 transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmingItemId(null)}
                        aria-label={`Cancel remove ${item.name}`}
                        className="rounded-lg bg-slate-100 px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-200 transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => (isEditing ? closeEdit() : openEdit(item))}
                        aria-label={`Edit ${item.name}`}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-emerald-50 hover:text-emerald-600 transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                      >
                        <Pencil className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openRemoveConfirm(item.id)}
                        aria-label={`Remove ${item.name}`}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>

                {isEditing && (
                  <div className="mt-2.5 rounded-xl border border-slate-200 bg-slate-50/80 p-3 space-y-2.5">
                    {isConfirmingUpdate && preview ? (
                      <div className="space-y-2.5">
                        <p className="text-xs font-medium text-slate-800 tabular-nums">
                          Apply change: {item.grams}g ({item.nutrition.calories} kcal) →{' '}
                          {parsedGrams}g ({preview.nutrition.calories} kcal)?
                        </p>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              onUpdate(meal, item.id, parsedGrams);
                              closeEdit();
                            }}
                            aria-label={`Confirm update ${item.name}`}
                            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                          >
                            Confirm Update
                          </button>
                          <button
                            type="button"
                            onClick={closeEdit}
                            aria-label={`Cancel edit ${item.name}`}
                            className="rounded-lg bg-slate-200/80 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200 transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="number"
                            min={1}
                            max={10000}
                            value={gramsInput}
                            onChange={(e) => setGramsInput(e.target.value)}
                            aria-label={`Edit grams for ${item.name}`}
                            className="w-24 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-900 tabular-nums focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                          />
                          <div className="flex flex-wrap items-center gap-1">
                            {GRAM_PRESETS.map((preset) => (
                              <button
                                key={preset}
                                type="button"
                                onClick={() => setGramsInput(String(preset))}
                                className="rounded-lg bg-white px-2 py-1 text-[11px] font-medium text-slate-600 ring-1 ring-slate-200 hover:bg-emerald-50 hover:text-emerald-700 hover:ring-emerald-200 transition-colors motion-reduce:transition-none"
                              >
                                {preset}g
                              </button>
                            ))}
                          </div>
                        </div>

                        {preview && (
                          <p className="text-xs text-slate-600 tabular-nums">
                            {preview.nutrition.calories} kcal · P {preview.nutrition.protein}g · C{' '}
                            {preview.nutrition.carbs}g · F {preview.nutrition.fat}g
                          </p>
                        )}

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={!isValidGrams}
                            onClick={() => setIsConfirmingUpdate(true)}
                            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                          >
                            Review Change
                          </button>
                          <button
                            type="button"
                            onClick={closeEdit}
                            aria-label={`Cancel edit ${item.name}`}
                            className="rounded-lg bg-slate-200/80 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200 transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
                          >
                            Cancel
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-3 text-xs text-slate-400">No foods logged yet</p>
      )}
    </section>
  );
}
