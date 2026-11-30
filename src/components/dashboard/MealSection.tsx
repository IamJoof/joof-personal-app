import { Plus, Trash2 } from 'lucide-react';
import { sumMealNutrition } from '../../domain/nutrition';
import type { LoggedFoodItem } from '../../types/food';
import type { MealType } from '../../types/health';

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
  onRemove: (meal: MealType, itemId: string) => void;
}

export function MealSection({ meal, items, onAdd, onRemove }: MealSectionProps) {
  const label = MEAL_LABELS[meal];
  const totals = sumMealNutrition(items);

  return (
    <section className="rounded-3xl border border-slate-200/70 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-900">{label}</h2>
          <p className="text-xs text-slate-500">{totals.calories} kcal</p>
        </div>

        <button
          type="button"
          onClick={() => onAdd(meal)}
          className="inline-flex items-center gap-1 rounded-full bg-pastel-sage px-3 py-1.5 text-xs font-semibold text-slate-800 hover:brightness-95 transition"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Add</span>
        </button>
      </div>

      {items.length > 0 ? (
        <ul className="mt-3 divide-y divide-slate-100">
          {items.map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-800">{item.name}</p>
                <p className="text-xs text-slate-500">
                  {item.grams}g · {item.nutrition.calories} kcal
                </p>
              </div>

              <button
                type="button"
                onClick={() => onRemove(meal, item.id)}
                aria-label={`Remove ${item.name}`}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-pastel-rose hover:text-rose-600 transition-colors"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2.5 text-xs text-slate-400">No foods logged yet</p>
      )}
    </section>
  );
}
