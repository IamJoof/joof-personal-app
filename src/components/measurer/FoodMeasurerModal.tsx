import { Scale, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { scaleNutritionByGrams } from '../../domain/nutrition';
import {
  defaultFoodSearchService,
  type FoodSearchService,
} from '../../services/foodSearchService';
import { useHealth } from '../../state/HealthContext';
import { useDailySummary } from '../../state/useDailySummary';
import type { FoodItem, LoggedFoodItem } from '../../types/food';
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
  const [gramsInput, setGramsInput] = useState(DEFAULT_GRAMS_INPUT);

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
    setGramsInput(DEFAULT_GRAMS_INPUT);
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

  const parsedGrams = Number(gramsInput);
  const isValidGrams =
    gramsInput.trim() !== '' &&
    Number.isFinite(parsedGrams) &&
    parsedGrams > 0 &&
    parsedGrams <= MAX_GRAMS;
  const canSubmit = selectedFood !== null && isValidGrams;

  const handleCreateCustomFood = (food: FoodItem) => {
    addCustomFood(food);
    setSelectedFood(food);
    setItems((prev) => [food, ...prev.filter((item) => item.id !== food.id)]);
  };

  const handleAddToMeal = () => {
    if (!selectedFood || !isValidGrams) {
      return;
    }

    const nutrition = scaleNutritionByGrams(selectedFood.per100g, parsedGrams);
    const loggedItem: LoggedFoodItem = {
      id: createLoggedFoodId(),
      foodId: selectedFood.id,
      name: selectedFood.name,
      grams: parsedGrams,
      nutrition,
      loggedAt: new Date().toISOString(),
    };

    addMealItem(selectedMeal, loggedItem);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="food-measurer-modal-title"
        className="flex max-h-[90vh] w-full max-w-lg flex-col rounded-t-3xl bg-white p-5 shadow-xl sm:rounded-3xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-slate-100 text-slate-800">
              <Scale className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="food-measurer-modal-title"
                className="text-base font-semibold text-slate-900"
              >
                Precision Food Measurer
              </h2>
              <p className="text-xs text-slate-500">{selectedDate}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-xl p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-4 gap-1.5" role="group" aria-label="Select meal">
          {MEAL_OPTIONS.map((option) => {
            const isActive = selectedMeal === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={isActive}
                onClick={() => setSelectedMeal(option.value)}
                className={`rounded-2xl py-2 text-xs font-semibold transition-colors ${
                  isActive
                    ? 'bg-slate-900 text-white'
                    : 'bg-[#faf9f6] text-slate-600 hover:bg-slate-100'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex-1 space-y-4 overflow-y-auto pr-0.5">
          <FoodSearchList
            query={query}
            onQueryChange={setQuery}
            items={items}
            isLoading={isLoading}
            isOfflineFallback={isOfflineFallback}
            selectedFoodId={selectedFood?.id ?? null}
            onSelectFood={setSelectedFood}
            onCreateCustomFood={handleCreateCustomFood}
          />

          {selectedFood && (
            <PortionControl
              food={selectedFood}
              gramsInput={gramsInput}
              onGramsChange={setGramsInput}
              remainingCalories={remainingCalories}
            />
          )}
        </div>

        <div className="mt-4 flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-2xl px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleAddToMeal}
            disabled={!canSubmit}
            className="rounded-2xl bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            Add to Meal
          </button>
        </div>
      </div>
    </div>
  );
}
