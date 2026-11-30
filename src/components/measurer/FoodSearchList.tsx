import { ChevronDown, ChevronUp, Loader2, Plus, Search, WifiOff } from 'lucide-react';
import { useState, type FormEvent } from 'react';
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

function createCustomFoodId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `custom-${crypto.randomUUID()}`;
  }
  return `custom-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

const MAX_CUSTOM_FOOD_NAME_LENGTH = 100;
const MAX_CUSTOM_MACRO = 100000;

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
  const [customCalories, setCustomCalories] = useState('');
  const [customProtein, setCustomProtein] = useState('');
  const [customCarbs, setCustomCarbs] = useState('');
  const [customFat, setCustomFat] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const resetCustomForm = () => {
    setCustomName('');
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

    const calories = parseNonNegativeNumber(customCalories, MAX_CUSTOM_MACRO);
    const protein = parseNonNegativeNumber(customProtein, MAX_CUSTOM_MACRO);
    const carbs = parseNonNegativeNumber(customCarbs, MAX_CUSTOM_MACRO);
    const fat = parseNonNegativeNumber(customFat, MAX_CUSTOM_MACRO);

    if (calories === null || protein === null || carbs === null || fat === null) {
      setFormError(`Calories and macros must be valid numbers between 0 and ${MAX_CUSTOM_MACRO}.`);
      return;
    }

    const newFood: FoodItem = {
      id: createCustomFoodId(),
      name: trimmedName,
      source: 'custom',
      per100g: {
        calories,
        protein,
        carbs,
        fat,
      },
    };

    onCreateCustomFood(newFood);
    onSelectFood(newFood);
    resetCustomForm();
    setIsCustomFormOpen(false);
  };

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
          aria-hidden="true"
        />
        <input
          type="search"
          maxLength={80}
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          aria-label="Search foods"
          placeholder="Search foods (e.g. chicken, oats, rice)..."
          className="w-full rounded-2xl border border-slate-200 bg-[#faf9f6] py-2.5 pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
        />
        {isLoading && (
          <Loader2
            className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-slate-400"
            aria-label="Searching foods"
          />
        )}
      </div>

      <div className="flex items-center justify-between gap-2">
        {isOfflineFallback ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-700">
            <WifiOff className="h-3 w-3" aria-hidden="true" />
            Offline / Local results
          </span>
        ) : (
          <span className="text-xs text-slate-500">
            {isLoading ? 'Searching...' : `${items.length} result${items.length === 1 ? '' : 's'}`}
          </span>
        )}

        <button
          type="button"
          onClick={() => setIsCustomFormOpen((prev) => !prev)}
          aria-expanded={isCustomFormOpen}
          className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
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
          className="space-y-2.5 rounded-2xl border border-slate-200 bg-[#faf9f6] p-3"
        >
          <div>
            <label htmlFor="custom-food-name" className="block text-[11px] font-medium text-slate-700">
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
              placeholder="e.g. Homemade Protein Bar"
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-slate-400 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div>
              <label
                htmlFor="custom-food-calories"
                className="block text-[11px] font-medium text-slate-700"
              >
                Calories / 100g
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
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-400 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="custom-food-protein"
                className="block text-[11px] font-medium text-slate-700"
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
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-400 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="custom-food-carbs"
                className="block text-[11px] font-medium text-slate-700"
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
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-400 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="custom-food-fat"
                className="block text-[11px] font-medium text-slate-700"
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
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-400 focus:outline-none"
              />
            </div>
          </div>

          {formError && (
            <p role="alert" className="text-xs font-medium text-rose-600">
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
              className="rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-200/70"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Save Custom Food
            </button>
          </div>
        </form>
      )}

      <div className="max-h-48 space-y-1.5 overflow-y-auto pr-0.5">
        {items.length === 0 && !isLoading ? (
          <p className="rounded-2xl bg-[#faf9f6] px-3 py-5 text-center text-xs text-slate-500">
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
                className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition-colors ${
                  isSelected
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200/80 bg-[#faf9f6] text-slate-900 hover:border-slate-300 hover:bg-slate-100/70'
                }`}
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{food.name}</p>
                  <div className="mt-0.5 flex items-center gap-1.5">
                    {food.brand && (
                      <span
                        className={`truncate text-[11px] ${
                          isSelected ? 'text-slate-300' : 'text-slate-500'
                        }`}
                      >
                        {food.brand}
                      </span>
                    )}
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                        isSelected
                          ? 'bg-white/15 text-slate-100'
                          : 'bg-slate-200/80 text-slate-600'
                      }`}
                    >
                      {SOURCE_LABELS[food.source]}
                    </span>
                  </div>
                </div>
                <span
                  className={`shrink-0 text-xs font-semibold ${
                    isSelected ? 'text-slate-100' : 'text-slate-700'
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
