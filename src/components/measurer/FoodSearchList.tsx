import { ChevronDown, ChevronUp, Loader2, Plus, Search, WifiOff } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { buildCustomFoodFromServing } from '../../domain/portion';
import type { FoodItem, FoodSource } from '../../types/food';

export interface FoodSearchListProps {
  query: string;
  onQueryChange: (value: string) => void;
  items: FoodItem[];
  isLoading: boolean;
  isOfflineFallback: boolean;
  selectedFoodId: string | null;
  onSelectFood: (food: FoodItem) => void;
  onCreateCustomFood: (food: FoodItem) => void;
}

const SOURCE_LABELS: Record<FoodSource, string> = {
  usda: 'USDA',
  openfoodfacts: 'OFF',
  seed: 'Local',
  custom: 'Custom',
};

const SKELETON_ROWS = [0, 1, 2] as const;

function createCustomFoodId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `custom-${crypto.randomUUID()}`;
  }
  return `custom-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

const MAX_CUSTOM_FOOD_NAME_LENGTH = 100;
const MAX_CUSTOM_MACRO = 100000;
const MIN_SERVING_GRAMS = 1;
const MAX_SERVING_GRAMS = 2000;
const DEFAULT_CUSTOM_UNIT = 'serving';
const DEFAULT_SERVING_GRAMS = '100';

const CUSTOM_UNIT_OPTIONS = ['serving', 'plate', 'bowl', 'cup', 'piece', 'tbsp'] as const;

function parseNonNegativeNumber(raw: string, max: number): number | null {
  const trimmed = raw.trim();
  if (trimmed === '') {
    return null;
  }
  const value = Number(trimmed);
  if (!Number.isFinite(value) || value < 0 || value > max) {
    return null;
  }
  return value;
}

function parseServingGrams(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === '') {
    return 100;
  }
  const value = Number(trimmed);
  if (!Number.isFinite(value) || value < MIN_SERVING_GRAMS || value > MAX_SERVING_GRAMS) {
    return null;
  }
  return value;
}

export function FoodSearchList({
  query,
  onQueryChange,
  items,
  isLoading,
  isOfflineFallback,
  selectedFoodId,
  onSelectFood,
  onCreateCustomFood,
}: FoodSearchListProps) {
  const [isCustomFormOpen, setIsCustomFormOpen] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customUnit, setCustomUnit] = useState<string>(DEFAULT_CUSTOM_UNIT);
  const [customServingGrams, setCustomServingGrams] = useState(DEFAULT_SERVING_GRAMS);
  const [customCalories, setCustomCalories] = useState('');
  const [customProtein, setCustomProtein] = useState('');
  const [customCarbs, setCustomCarbs] = useState('');
  const [customFat, setCustomFat] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const resetCustomForm = () => {
    setCustomName('');
    setCustomUnit(DEFAULT_CUSTOM_UNIT);
    setCustomServingGrams(DEFAULT_SERVING_GRAMS);
    setCustomCalories('');
    setCustomProtein('');
    setCustomCarbs('');
    setCustomFat('');
    setFormError(null);
  };

  const handleCreateSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = customName.trim();
    if (trimmedName.length === 0) {
      setFormError('Please enter a food name.');
      return;
    }

    const servingGrams = parseServingGrams(customServingGrams);
    if (servingGrams === null) {
      setFormError(
        `Grams per serving must be a valid number between ${MIN_SERVING_GRAMS} and ${MAX_SERVING_GRAMS}.`,
      );
      return;
    }

    const calories = parseNonNegativeNumber(customCalories, MAX_CUSTOM_MACRO);
    const protein = parseNonNegativeNumber(customProtein, MAX_CUSTOM_MACRO);
    const carbs = parseNonNegativeNumber(customCarbs, MAX_CUSTOM_MACRO);
    const fat = parseNonNegativeNumber(customFat, MAX_CUSTOM_MACRO);

    if (calories === null || protein === null || carbs === null || fat === null) {
      setFormError(`Calories and macros must be valid numbers between 0 and ${MAX_CUSTOM_MACRO}.`);
      return;
    }

    const newFood = buildCustomFoodFromServing({
      id: createCustomFoodId(),
      name: trimmedName,
      unitLabel: customUnit,
      servingGrams,
      servingNutrition: {
        calories,
        protein,
        carbs,
        fat,
      },
    });

    onCreateCustomFood(newFood);
    onSelectFood(newFood);
    resetCustomForm();
    setIsCustomFormOpen(false);
  };

  const customInputClass =
    'mt-1 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 tabular-nums transition-colors motion-reduce:transition-none focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-white/15 dark:bg-[#16221d] dark:text-[#eef5f0]';

  return (
    <div className="flex min-h-0 flex-1 flex-col space-y-3">
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-[#7c9287]"
          aria-hidden="true"
        />
        <input
          type="search"
          maxLength={80}
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          aria-label="Search foods"
          placeholder="Search foods (e.g. chicken, oats, rice)..."
          className="w-full rounded-2xl border border-slate-200/90 bg-[#f6f7f5] py-2.5 pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400 transition-colors motion-reduce:transition-none focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-white/15 dark:bg-[#1c2b25] dark:text-[#eef5f0] dark:placeholder:text-[#6f857a] dark:focus:bg-[#21332c]"
        />
        {isLoading && (
          <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2">
            <Loader2
              className="h-4 w-4 animate-spin text-emerald-600 dark:text-emerald-400"
              aria-label="Searching foods"
            />
          </span>
        )}
      </div>

      <div className="flex min-h-[28px] items-center justify-between gap-2">
        {isLoading ? (
          <span
            role="status"
            aria-live="polite"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300"
          >
            <span
              className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse motion-reduce:animate-none"
              aria-hidden="true"
            />
            Searching nutrition databases...
          </span>
        ) : isOfflineFallback ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/80 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-800 dark:border-amber-400/30 dark:bg-amber-950/50 dark:text-amber-200">
            <WifiOff className="h-3 w-3 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            Offline / Local results
          </span>
        ) : (
          <span className="text-xs text-slate-500 tabular-nums dark:text-[#94a89e]">
            {items.length} result{items.length === 1 ? '' : 's'}
          </span>
        )}

        <button
          type="button"
          onClick={() => setIsCustomFormOpen((prev) => !prev)}
          aria-expanded={isCustomFormOpen}
          className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-semibold text-emerald-700 transition-colors motion-reduce:transition-none hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:text-emerald-300 dark:hover:bg-emerald-500/15"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add Custom Food
          {isCustomFormOpen ? (
            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>
      </div>

      {isCustomFormOpen && (
        <form
          aria-label="Add custom food"
          onSubmit={handleCreateSubmit}
          noValidate
          className="space-y-3 rounded-2xl border border-slate-200/80 bg-[#f6f7f5] p-3.5 dark:border-white/10 dark:bg-[#1c2b25]"
        >
          <div>
            <label htmlFor="custom-food-name" className="block text-[11px] font-medium text-slate-700 dark:text-[#c7d6ce]">
              Food name
            </label>
            <input
              id="custom-food-name"
              type="text"
              maxLength={MAX_CUSTOM_FOOD_NAME_LENGTH}
              value={customName}
              onChange={(event) => {
                setCustomName(event.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="e.g. Chicken Adobo"
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 transition-colors motion-reduce:transition-none focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-white/15 dark:bg-[#16221d] dark:text-[#eef5f0] dark:placeholder:text-[#6f857a]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label
                htmlFor="custom-food-unit"
                className="block text-[11px] font-medium text-slate-700 dark:text-[#c7d6ce]"
              >
                Household unit (per 1)
              </label>
              <select
                id="custom-food-unit"
                aria-label="Custom food unit"
                value={customUnit}
                onChange={(event) => {
                  setCustomUnit(event.target.value);
                  if (formError) setFormError(null);
                }}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 transition-colors motion-reduce:transition-none focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-white/15 dark:bg-[#16221d] dark:text-[#eef5f0]"
              >
                {CUSTOM_UNIT_OPTIONS.map((unit) => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="custom-food-grams"
                className="block text-[11px] font-medium text-slate-700 dark:text-[#c7d6ce]"
              >
                Grams per {customUnit} (optional)
              </label>
              <input
                id="custom-food-grams"
                aria-label="Grams per serving"
                type="number"
                inputMode="decimal"
                min={MIN_SERVING_GRAMS}
                max={MAX_SERVING_GRAMS}
                step="any"
                value={customServingGrams}
                onChange={(event) => {
                  setCustomServingGrams(event.target.value);
                  if (formError) setFormError(null);
                }}
                className={customInputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div>
              <label
                htmlFor="custom-food-calories"
                className="block text-[11px] font-medium text-slate-700 dark:text-[#c7d6ce]"
              >
                Calories / {customUnit}
              </label>
              <input
                id="custom-food-calories"
                type="number"
                inputMode="decimal"
                min={0}
                max={MAX_CUSTOM_MACRO}
                step="any"
                value={customCalories}
                onChange={(event) => {
                  setCustomCalories(event.target.value);
                  if (formError) setFormError(null);
                }}
                className={customInputClass}
              />
            </div>

            <div>
              <label
                htmlFor="custom-food-protein"
                className="block text-[11px] font-medium text-slate-700 dark:text-[#c7d6ce]"
              >
                Protein (g)
              </label>
              <input
                id="custom-food-protein"
                type="number"
                inputMode="decimal"
                min={0}
                max={MAX_CUSTOM_MACRO}
                step="any"
                value={customProtein}
                onChange={(event) => {
                  setCustomProtein(event.target.value);
                  if (formError) setFormError(null);
                }}
                className={customInputClass}
              />
            </div>

            <div>
              <label
                htmlFor="custom-food-carbs"
                className="block text-[11px] font-medium text-slate-700 dark:text-[#c7d6ce]"
              >
                Carbs (g)
              </label>
              <input
                id="custom-food-carbs"
                type="number"
                inputMode="decimal"
                min={0}
                max={MAX_CUSTOM_MACRO}
                step="any"
                value={customCarbs}
                onChange={(event) => {
                  setCustomCarbs(event.target.value);
                  if (formError) setFormError(null);
                }}
                className={customInputClass}
              />
            </div>

            <div>
              <label
                htmlFor="custom-food-fat"
                className="block text-[11px] font-medium text-slate-700 dark:text-[#c7d6ce]"
              >
                Fat (g)
              </label>
              <input
                id="custom-food-fat"
                type="number"
                inputMode="decimal"
                min={0}
                max={MAX_CUSTOM_MACRO}
                step="any"
                value={customFat}
                onChange={(event) => {
                  setCustomFat(event.target.value);
                  if (formError) setFormError(null);
                }}
                className={customInputClass}
              />
            </div>
          </div>

          {formError && (
            <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
              {formError}
            </p>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                resetCustomForm();
                setIsCustomFormOpen(false);
              }}
              className="rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors motion-reduce:transition-none hover:bg-slate-200/70 dark:text-[#c7d6ce] dark:hover:bg-white/10"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors motion-reduce:transition-none hover:bg-emerald-700"
            >
              Save Custom Food
            </button>
          </div>
        </form>
      )}

      <div className="min-h-[13.5rem] max-h-56 space-y-2 overflow-y-auto pr-1 md:max-h-[22rem]">
        {isLoading ? (
          SKELETON_ROWS.map((index) => (
            <div
              key={index}
              data-testid="food-search-skeleton"
              aria-hidden="true"
              className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/70 bg-white px-3.5 py-3 dark:border-white/10 dark:bg-[#1c2b25]"
            >
              <div className="min-w-0 flex-1 space-y-2">
                <div className="animate-shimmer h-3.5 w-2/3 rounded-lg" />
                <div className="flex items-center gap-2">
                  <div className="animate-shimmer h-3 w-12 rounded-full" />
                  <div className="animate-shimmer h-3 w-24 rounded-full" />
                </div>
              </div>
              <div className="animate-shimmer h-6 w-20 shrink-0 rounded-full" />
            </div>
          ))
        ) : items.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-200 bg-[#f6f7f5] px-4 py-8 text-center text-xs text-slate-500 dark:border-white/15 dark:bg-[#1c2b25] dark:text-[#94a89e]">
            No matching foods found. Try another search or add a custom food.
          </p>
        ) : (
          items.map((food) => {
            const isSelected = food.id === selectedFoodId;
            return (
              <button
                key={food.id}
                type="button"
                onClick={() => onSelectFood(food)}
                aria-pressed={isSelected}
                className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-3.5 py-3 text-left transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                  isSelected
                    ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                    : 'border-slate-200/80 bg-white text-slate-900 hover:border-emerald-300 hover:bg-emerald-50/40 dark:border-white/10 dark:bg-[#1c2b25] dark:text-[#eef5f0] dark:hover:border-emerald-500/40 dark:hover:bg-[#21332c]'
                }`}
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{food.name}</p>
                  <div className="mt-0.5 flex items-center gap-1.5">
                    {food.brand && (
                      <span
                        className={`truncate text-[11px] ${
                          isSelected ? 'text-emerald-100' : 'text-slate-500 dark:text-[#94a89e]'
                        }`}
                      >
                        {food.brand}
                      </span>
                    )}
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                        isSelected
                          ? 'bg-white/20 text-white'
                          : 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-[#c7d6ce]'
                      }`}
                    >
                      {SOURCE_LABELS[food.source]}
                    </span>
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums ${
                    isSelected
                      ? 'bg-white/15 text-white'
                      : 'bg-[#f6f7f5] text-slate-700 dark:bg-[#16221d] dark:text-[#c7d6ce]'
                  }`}
                >
                  {Math.round(food.per100g.calories)} kcal/100g
                </span>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
