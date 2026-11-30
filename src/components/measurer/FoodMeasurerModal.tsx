import { Scale, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { scaleNutritionByGrams } from '../../domain/nutrition';
import {
  calculateGramsFromPortion,
  getAvailableServings,
  GRAM_SERVING,
} from '../../domain/portion';
import {
  defaultFoodSearchService,
  type FoodSearchService,
} from '../../services/foodSearchService';
import { useHealth } from '../../state/HealthContext';
import { useDailySummary } from '../../state/useDailySummary';
import type { FoodItem, LoggedFoodItem, ServingOption } from '../../types/food';
import type { MealType } from '../../types/health';
import { FoodSearchList } from './FoodSearchList';
import { PortionControl } from './PortionControl';

export interface FoodMeasurerModalProps {
  isOpen: boolean;
  initialMeal: MealType;
  onClose: () => void;
  searchService?: FoodSearchService;
  debounceMs?: number;
}

const DEFAULT_DEBOUNCE_MS = 350;
const DEFAULT_QUANTITY_INPUT = '1';
const DEFAULT_GRAMS_INPUT = '100';
const MAX_GRAMS = 10000;

const MEAL_OPTIONS: Array<{ value: MealType; label: string }> = [
  { value: 'breakfast', label: 'Breakfast' },
  { value: 'lunch', label: 'Lunch' },
  { value: 'dinner', label: 'Dinner' },
  { value: 'snacks', label: 'Snacks' },
];

function createLoggedFoodId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `logged-${crypto.randomUUID()}`;
  }
  return `logged-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function FoodMeasurerModal({
  isOpen,
  initialMeal,
  onClose,
  searchService = defaultFoodSearchService,
  debounceMs = DEFAULT_DEBOUNCE_MS,
}: FoodMeasurerModalProps) {
  const { selectedDate, customFoods, addMealItem, addCustomFood } = useHealth();
  const { remainingCalories } = useDailySummary();
  const customFoodsRef = useRef(customFoods);
  customFoodsRef.current = customFoods;

  const [selectedMeal, setSelectedMeal] = useState<MealType>(initialMeal);
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<FoodItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOfflineFallback, setIsOfflineFallback] = useState(false);
  const [selectedFood, setSelectedFood] = useState<FoodItem | null>(null);
  const [selectedServing, setSelectedServing] = useState<ServingOption | null>(null);
  const [quantityInput, setQuantityInput] = useState(DEFAULT_QUANTITY_INPUT);

  useEffect(() => {
    if (isOpen) {
      setSelectedMeal(initialMeal);
      return;
    }

    setQuery('');
    setItems([]);
    setIsLoading(false);
    setIsOfflineFallback(false);
    setSelectedFood(null);
    setSelectedServing(null);
    setQuantityInput(DEFAULT_QUANTITY_INPUT);
  }, [isOpen, initialMeal]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const controller = new AbortController();
    setIsLoading(true);

    const timer = setTimeout(() => {
      searchService
        .search(query, customFoodsRef.current, controller.signal)
        .then((result) => {
          if (controller.signal.aborted) {
            return;
          }
          setItems(result.items);
          setIsOfflineFallback(result.isOfflineFallback);
        })
        .catch((error: unknown) => {
          if (controller.signal.aborted) {
            return;
          }
          if (error instanceof DOMException && error.name === 'AbortError') {
            return;
          }
          setItems([]);
          setIsOfflineFallback(false);
        })
        .finally(() => {
          if (!controller.signal.aborted) {
            setIsLoading(false);
          }
        });
    }, debounceMs);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [isOpen, query, searchService, debounceMs]);

  if (!isOpen) {
    return null;
  }

  const availableServings = selectedFood ? getAvailableServings(selectedFood) : [];
  const activeServing = selectedServing ?? availableServings[0] ?? GRAM_SERVING;

  const trimmedQty = quantityInput.trim();
  const parsedQty = trimmedQty === '' ? Number.NaN : Number(trimmedQty);
  const computedGrams = calculateGramsFromPortion(parsedQty, activeServing.grams);
  const isValidPortion =
    trimmedQty !== '' &&
    Number.isFinite(parsedQty) &&
    parsedQty > 0 &&
    computedGrams > 0 &&
    computedGrams <= MAX_GRAMS;
  const canSubmit = selectedFood !== null && isValidPortion;

  const handleSelectFood = (food: FoodItem) => {
    const servings = getAvailableServings(food);
    setSelectedFood(food);
    setSelectedServing(servings[0]);
    setQuantityInput(DEFAULT_QUANTITY_INPUT);
  };

  const handleServingChange = (nextServing: ServingOption) => {
    setSelectedServing(nextServing);
    setQuantityInput(nextServing.label === 'g' ? DEFAULT_GRAMS_INPUT : DEFAULT_QUANTITY_INPUT);
  };

  const handleCreateCustomFood = (food: FoodItem) => {
    addCustomFood(food);
    handleSelectFood(food);
    setItems((prev) => [food, ...prev.filter((item) => item.id !== food.id)]);
  };

  const handleAddToMeal = () => {
    if (!selectedFood || !isValidPortion) {
      return;
    }

    const nutrition = scaleNutritionByGrams(selectedFood.per100g, computedGrams);
    const loggedItem: LoggedFoodItem = {
      id: createLoggedFoodId(),
      foodId: selectedFood.id,
      name: selectedFood.name,
      grams: computedGrams,
      nutrition,
      loggedAt: new Date().toISOString(),
      portion: {
        quantity: parsedQty,
        unitLabel: activeServing.label,
        gramsPerUnit: activeServing.grams,
        isEstimated: activeServing.isEstimated,
      },
    };

    addMealItem(selectedMeal, loggedItem);
    onClose();
  };

  return (
    <div className="animate-modal-backdrop fixed inset-0 z-50 flex items-end justify-center bg-slate-900/45 p-0 backdrop-blur-sm dark:bg-black/70 md:items-center md:p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="food-measurer-modal-title"
        className="animate-modal-panel flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-slate-200/80 bg-white shadow-2xl dark:border-emerald-500/20 dark:bg-[#16221d] md:max-h-[88vh] md:max-w-3xl md:rounded-3xl lg:max-w-4xl"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-emerald-100/80 bg-gradient-to-r from-[#f4fcf6] via-white to-white px-5 py-4 dark:border-white/10 dark:from-[#15251e] dark:via-[#16221d] dark:to-[#16221d]">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm shadow-emerald-600/20">
              <Scale className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="food-measurer-modal-title"
                className="text-base font-semibold text-slate-900 dark:text-[#eef5f0]"
              >
                Precision Food Measurer
              </h2>
              <p className="text-xs text-slate-500 tabular-nums dark:text-[#94a89e]">{selectedDate}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-xl p-1.5 text-slate-400 transition-colors motion-reduce:transition-none hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:text-[#7c9287] dark:hover:bg-white/10 dark:hover:text-[#eef5f0]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 md:overflow-hidden">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
            <div className="flex min-h-0 flex-col space-y-4 md:col-span-7">
              <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Select meal">
                {MEAL_OPTIONS.map((option) => {
                  const isActive = selectedMeal === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setSelectedMeal(option.value)}
                      className={`rounded-2xl py-2 text-xs font-semibold transition-all motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                        isActive
                          ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-sm shadow-emerald-600/20'
                          : 'bg-[#f6f7f5] text-slate-600 hover:bg-emerald-50/70 hover:text-emerald-800 dark:bg-[#1c2b25] dark:text-[#94a89e] dark:hover:bg-emerald-500/15 dark:hover:text-emerald-300'
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>

              <FoodSearchList
                query={query}
                onQueryChange={setQuery}
                items={items}
                isLoading={isLoading}
                isOfflineFallback={isOfflineFallback}
                selectedFoodId={selectedFood?.id ?? null}
                onSelectFood={handleSelectFood}
                onCreateCustomFood={handleCreateCustomFood}
              />
            </div>

            <div className="flex flex-col justify-between gap-4 md:col-span-5 md:border-l md:border-slate-100 md:dark:border-white/10 md:pl-5">
              {selectedFood ? (
                <PortionControl
                  food={selectedFood}
                  servings={availableServings}
                  selectedServing={activeServing}
                  onServingChange={handleServingChange}
                  quantityInput={quantityInput}
                  onQuantityChange={setQuantityInput}
                  remainingCalories={remainingCalories}
                />
              ) : (
                <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-emerald-200/80 bg-gradient-to-br from-emerald-50/40 via-[#f6f7f5] to-teal-50/30 px-5 py-8 text-center dark:border-emerald-500/25 dark:from-emerald-950/30 dark:via-[#1c2b25] dark:to-teal-950/20">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm shadow-emerald-600/20">
                    <Scale className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <p className="mt-3 text-xs font-medium leading-relaxed text-slate-600 dark:text-[#94a89e]">
                    Select a food on the left to measure portions &amp; macros
                  </p>
                </div>
              )}

              <div className="sticky bottom-0 flex items-center justify-end gap-2.5 border-t border-slate-100 bg-white pt-3 dark:border-white/10 dark:bg-[#16221d]">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-2xl px-4 py-2.5 text-xs font-semibold text-slate-600 transition-colors motion-reduce:transition-none hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:text-[#c7d6ce] dark:hover:bg-white/10"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleAddToMeal}
                  disabled={!canSubmit}
                  className="flex-1 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 px-5 py-2.5 text-xs font-semibold text-white shadow-sm shadow-emerald-600/20 transition-all hover:from-emerald-600 hover:to-teal-700 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:cursor-not-allowed disabled:from-slate-200 disabled:to-slate-200 disabled:text-slate-400 disabled:shadow-none dark:disabled:from-[#23342d] dark:disabled:to-[#23342d] dark:disabled:text-[#6b8076] md:flex-none"
                >
                  Add to Meal
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
