import { useState, type ReactNode } from 'react';
import { Apple, Moon, Pencil, Plus, Sun, Sunrise, Trash2, Utensils } from 'lucide-react';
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

const MEAL_THEMES: Record<
  MealType,
  {
    icon: ReactNode;
    cardClass: string;
    iconBadgeClass: string;
    calorieBadgeClass: string;
    addBtnClass: string;
    emptyBoxClass: string;
  }
> = {
  breakfast: {
    icon: <Sunrise className="h-4 w-4" aria-hidden="true" />,
    cardClass:
      'border-amber-200/70 bg-gradient-to-br from-[#fffaf5] via-white to-amber-50/35 dark:border-amber-400/20 dark:from-[#231d17] dark:via-[#16221d] dark:to-[#1a1c18]',
    iconBadgeClass:
      'bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-sm shadow-orange-500/20',
    calorieBadgeClass:
      'bg-amber-50 text-amber-800 ring-1 ring-amber-200/70 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/25',
    addBtnClass:
      'bg-amber-50 text-amber-800 ring-1 ring-amber-200/80 hover:bg-amber-100 focus-visible:ring-amber-500 dark:bg-amber-500/15 dark:text-amber-200 dark:ring-amber-400/30 dark:hover:bg-amber-500/25 dark:focus-visible:ring-offset-[#16221d]',
    emptyBoxClass: 'border-amber-200/70 bg-amber-50/30 dark:border-amber-400/20 dark:bg-amber-950/20',
  },
  lunch: {
    icon: <Sun className="h-4 w-4" aria-hidden="true" />,
    cardClass:
      'border-emerald-200/70 bg-gradient-to-br from-[#f4fcf6] via-white to-emerald-50/35 dark:border-emerald-500/20 dark:from-[#15251e] dark:via-[#16221d] dark:to-[#13201b]',
    iconBadgeClass:
      'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm shadow-emerald-600/20',
    calorieBadgeClass:
      'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200/70 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/25',
    addBtnClass:
      'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80 hover:bg-emerald-100 focus-visible:ring-emerald-500 dark:bg-emerald-500/15 dark:text-emerald-200 dark:ring-emerald-400/30 dark:hover:bg-emerald-500/25 dark:focus-visible:ring-offset-[#16221d]',
    emptyBoxClass:
      'border-emerald-200/70 bg-emerald-50/30 dark:border-emerald-500/20 dark:bg-emerald-950/20',
  },
  dinner: {
    icon: <Moon className="h-4 w-4" aria-hidden="true" />,
    cardClass:
      'border-indigo-200/70 bg-gradient-to-br from-[#f7f7ff] via-white to-indigo-50/35 dark:border-indigo-400/20 dark:from-[#1c1d2b] dark:via-[#16221d] dark:to-[#181b25]',
    iconBadgeClass:
      'bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm shadow-indigo-500/20',
    calorieBadgeClass:
      'bg-indigo-50 text-indigo-800 ring-1 ring-indigo-200/70 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-400/25',
    addBtnClass:
      'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200/80 hover:bg-indigo-100 focus-visible:ring-indigo-500 dark:bg-indigo-500/15 dark:text-indigo-200 dark:ring-indigo-400/30 dark:hover:bg-indigo-500/25 dark:focus-visible:ring-offset-[#16221d]',
    emptyBoxClass: 'border-indigo-200/70 bg-indigo-50/30 dark:border-indigo-400/20 dark:bg-indigo-950/20',
  },
  snacks: {
    icon: <Apple className="h-4 w-4" aria-hidden="true" />,
    cardClass:
      'border-rose-200/70 bg-gradient-to-br from-[#fff6f8] via-white to-rose-50/35 dark:border-rose-400/20 dark:from-[#26191f] dark:via-[#16221d] dark:to-[#1d181c]',
    iconBadgeClass:
      'bg-gradient-to-br from-rose-400 to-pink-500 text-white shadow-sm shadow-rose-500/20',
    calorieBadgeClass:
      'bg-rose-50 text-rose-800 ring-1 ring-rose-200/70 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/25',
    addBtnClass:
      'bg-rose-50 text-rose-700 ring-1 ring-rose-200/80 hover:bg-rose-100 focus-visible:ring-rose-500 dark:bg-rose-500/15 dark:text-rose-200 dark:ring-rose-400/30 dark:hover:bg-rose-500/25 dark:focus-visible:ring-offset-[#16221d]',
    emptyBoxClass: 'border-rose-200/70 bg-rose-50/30 dark:border-rose-400/20 dark:bg-rose-950/20',
  },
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
  const theme = MEAL_THEMES[meal];
  const totals = sumMealNutrition(items);

  return (
    <section
      className={`flex flex-col rounded-3xl border p-4 sm:p-5 shadow-[0_8px_28px_-8px_rgba(26,29,26,0.08)] dark:shadow-[0_10px_28px_-10px_rgba(0,0,0,0.45)] transition-shadow duration-200 motion-reduce:transition-none hover:shadow-lg ${theme.cardClass}`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl ${theme.iconBadgeClass}`}
            aria-hidden="true"
          >
            {theme.icon}
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold tracking-tight text-[#1a1d1a] dark:text-[#eef5f0]">{label}</h2>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums ${theme.calorieBadgeClass}`}
              >
                {totals.calories} kcal
              </span>
            </div>
            {items.length > 0 && (
              <p className="mt-0.5 text-[11px] font-medium text-slate-500 tabular-nums dark:text-[#94a89e]">
                P {totals.protein}g · C {totals.carbs}g · F {totals.fat}g
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onAdd(meal)}
          className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all active:scale-[0.97] motion-reduce:transition-none motion-reduce:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${theme.addBtnClass}`}
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Add</span>
        </button>
      </div>

      {items.length > 0 ? (
        <ul className="mt-3.5 space-y-2 border-t border-slate-100/90 pt-3 dark:border-white/10">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/50 bg-white/90 px-3 py-2.5 transition-colors motion-reduce:transition-none hover:border-emerald-200/80 hover:bg-emerald-50/30 dark:border-white/10 dark:bg-[#1c2b25]/85 dark:hover:border-emerald-500/30 dark:hover:bg-[#21332c]"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-[#1a1d1a] dark:text-[#eef5f0]">{item.name}</p>
                <div className="mt-0.5 flex items-center gap-1.5">
                  <p className="text-xs text-slate-500 tabular-nums dark:text-[#94a89e]">
                    {formatPortionSummary(item)} · {item.nutrition.calories} kcal
                  </p>
                  {item.portion?.isEstimated && (
                    <span className="inline-flex shrink-0 items-center rounded-full border border-amber-200/80 bg-amber-50 px-1.5 py-0.25 text-[10px] font-medium text-amber-800 dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-200">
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
                    className="rounded-lg bg-slate-100 px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-200 transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 dark:bg-white/10 dark:text-[#c7d6ce] dark:hover:bg-white/15"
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
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-emerald-50 hover:text-emerald-700 transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:text-[#7c9287] dark:hover:bg-emerald-500/15 dark:hover:text-emerald-300"
                  >
                    <Pencil className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingItemId(item.id)}
                    aria-label={`Remove ${item.name}`}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 dark:text-[#7c9287] dark:hover:bg-rose-500/15 dark:hover:text-rose-300"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <div
          className={`mt-3.5 flex items-center gap-2.5 rounded-2xl border border-dashed px-3.5 py-3 ${theme.emptyBoxClass}`}
        >
          <Utensils className="h-3.5 w-3.5 text-slate-400 shrink-0 dark:text-[#7c9287]" aria-hidden="true" />
          <p className="text-xs font-medium text-slate-400 dark:text-[#7c9287]">No foods logged yet</p>
        </div>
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
