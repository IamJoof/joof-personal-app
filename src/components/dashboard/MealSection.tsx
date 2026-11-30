import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { sumMealNutrition } from '../../domain/nutrition';
import { formatPortionSummary } from '../../domain/portion';
import type { LoggedFoodItem, LoggedPortion } from '../../types/food';
import type { MealType } from '../../types/health';
import { EditMealItemModal } from './EditMealItemModal';

const MEAL_LABELS: Record<MealType, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Dinner',
  snacks: 'Snacks',
};

interface MealSectionProps {
  meal: MealType;
  items: LoggedFoodItem[];
  onAdd: (meal: MealType) => void;
  onUpdate: (
    meal: MealType,
    itemId: string,
    newGrams: number,
    newPortion?: LoggedPortion,
  ) => void;
  onRemove: (meal: MealType, itemId: string) => void;
}

export function MealSection({ meal, items, onAdd, onUpdate, onRemove }: MealSectionProps) {
  const [confirmingItemId, setConfirmingItemId] = useState<string | null>(null);
  const [editingItem, setEditingItem] = useState<LoggedFoodItem | null>(null);

  const label = MEAL_LABELS[meal];
  const totals = sumMealNutrition(items);

  return (
    <section className="flex flex-col rounded-2xl border border-slate-200/60 bg-white p-4 sm:p-5 shadow-[0_6px_24px_-6px_rgba(26,29,26,0.06)]">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <h2 className="text-base font-semibold tracking-tight text-[#1a1d1a]">{label}</h2>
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
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-3 py-2.5 first:pt-1 last:pb-0"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-[#1a1d1a]">{item.name}</p>
                <div className="mt-0.5 flex items-center gap-1.5">
                  <p className="text-xs text-slate-500 tabular-nums">
                    {formatPortionSummary(item)} · {item.nutrition.calories} kcal
                  </p>
                  {item.portion?.isEstimated && (
                    <span className="inline-flex shrink-0 items-center rounded-full border border-amber-200/80 bg-amber-50 px-1.5 py-0.25 text-[10px] font-medium text-amber-800">
                      Est.
                    </span>
                  )}
                </div>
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
                    onClick={() => {
                      setConfirmingItemId(null);
                      setEditingItem(item);
                    }}
                    aria-label={`Edit ${item.name}`}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-emerald-50 hover:text-emerald-700 transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                  >
                    <Pencil className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingItemId(item.id)}
                    aria-label={`Remove ${item.name}`}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-xs text-slate-400">No foods logged yet</p>
      )}

      {editingItem && (
        <EditMealItemModal
          item={editingItem}
          mealLabel={label}
          onConfirm={(newGrams, newPortion) => onUpdate(meal, editingItem.id, newGrams, newPortion)}
          onClose={() => setEditingItem(null)}
        />
      )}
    </section>
  );
}
