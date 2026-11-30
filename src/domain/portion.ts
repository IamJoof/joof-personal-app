import type {
  FoodItem,
  LoggedFoodItem,
  LoggedPortion,
  NutritionTotals,
  ServingOption,
} from '../types/food';
import { clampNonNegative } from './nutrition';

export const GRAM_SERVING: ServingOption = {
  id: 'g',
  label: 'g',
  grams: 1,
  isEstimated: false,
};

export const ESTIMATED_SERVINGS: ServingOption[] = [
  { id: 'est-serving', label: 'serving', grams: 100, isEstimated: true },
  { id: 'est-cup', label: 'cup', grams: 200, isEstimated: true },
  { id: 'est-bowl', label: 'bowl', grams: 300, isEstimated: true },
  { id: 'est-tbsp', label: 'tbsp', grams: 15, isEstimated: true },
  { id: 'est-piece', label: 'piece', grams: 50, isEstimated: true },
];

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function getAvailableServings(food: FoodItem): ServingOption[] {
  if (food.servings && food.servings.length > 0) {
    return [...food.servings, GRAM_SERVING];
  }
  return [...ESTIMATED_SERVINGS, GRAM_SERVING];
}

export function resolveLoggedPortion(item: LoggedFoodItem): LoggedPortion {
  const portion = item.portion;
  if (
    portion &&
    Number.isFinite(portion.quantity) &&
    portion.quantity > 0 &&
    Number.isFinite(portion.gramsPerUnit) &&
    portion.gramsPerUnit > 0 &&
    typeof portion.unitLabel === 'string' &&
    portion.unitLabel.trim().length > 0
  ) {
    return portion;
  }

  return {
    quantity: item.grams,
    unitLabel: 'g',
    gramsPerUnit: 1,
    isEstimated: false,
  };
}

export function calculateGramsFromPortion(quantity: number, gramsPerUnit: number): number {
  if (
    !Number.isFinite(quantity) ||
    quantity <= 0 ||
    !Number.isFinite(gramsPerUnit) ||
    gramsPerUnit <= 0
  ) {
    return 0;
  }
  return round1(quantity * gramsPerUnit);
}

export function formatPortionSummary(item: LoggedFoodItem): string {
  const portion = resolveLoggedPortion(item);
  if (portion.unitLabel === 'g') {
    return `${item.grams}g`;
  }
  return `${portion.quantity} ${portion.unitLabel} (~${Math.round(item.grams)}g)`;
}

export interface CustomFoodFromServingParams {
  id: string;
  name: string;
  unitLabel: string;
  servingGrams: number;
  servingNutrition: NutritionTotals;
}

export function buildCustomFoodFromServing(params: CustomFoodFromServingParams): FoodItem {
  const safeGrams =
    Number.isFinite(params.servingGrams) && params.servingGrams > 0 ? params.servingGrams : 100;
  const cleanUnitLabel = params.unitLabel.trim() || 'serving';
  const cleanName = params.name.trim();
  const factor = 100 / safeGrams;

  return {
    id: params.id,
    name: cleanName,
    source: 'custom',
    per100g: {
      calories: round1(clampNonNegative(params.servingNutrition.calories) * factor),
      protein: round1(clampNonNegative(params.servingNutrition.protein) * factor),
      carbs: round1(clampNonNegative(params.servingNutrition.carbs) * factor),
      fat: round1(clampNonNegative(params.servingNutrition.fat) * factor),
    },
    servings: [
      {
        id: 'custom-serving',
        label: cleanUnitLabel,
        grams: safeGrams,
        isEstimated: false,
      },
    ],
  };
}
