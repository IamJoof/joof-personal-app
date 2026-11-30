import type { LoggedFoodItem, NutritionTotals } from '../types/food';
import type { DailyMeals } from '../types/health';

const ZERO_NUTRITION: NutritionTotals = {
  calories: 0,
  protein: 0,
  carbs: 0,
  fat: 0,
};

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function clampNonNegative(value: number, max?: number): number {
  if (!Number.isFinite(value) || value < 0) {
    return 0;
  }
  if (max !== undefined && Number.isFinite(max)) {
    return Math.max(0, Math.min(value, max));
  }
  return value;
}

export function scaleNutritionByGrams(
  per100g: NutritionTotals,
  grams: number,
): NutritionTotals {
  if (!Number.isFinite(grams) || grams <= 0) {
    return { ...ZERO_NUTRITION };
  }

  const factor = grams / 100;
  return {
    calories: Math.round(clampNonNegative(per100g.calories) * factor),
    protein: round1(clampNonNegative(per100g.protein) * factor),
    carbs: round1(clampNonNegative(per100g.carbs) * factor),
    fat: round1(clampNonNegative(per100g.fat) * factor),
  };
}

export function sumMealNutrition(items: LoggedFoodItem[]): NutritionTotals {
  let calories = 0;
  let protein = 0;
  let carbs = 0;
  let fat = 0;

  for (const item of items) {
    calories += clampNonNegative(item.nutrition.calories);
    protein += clampNonNegative(item.nutrition.protein);
    carbs += clampNonNegative(item.nutrition.carbs);
    fat += clampNonNegative(item.nutrition.fat);
  }

  return {
    calories: Math.round(calories),
    protein: round1(protein),
    carbs: round1(carbs),
    fat: round1(fat),
  };
}

export function sumDailyNutrition(meals: DailyMeals): NutritionTotals {
  return sumMealNutrition([
    ...meals.breakfast,
    ...meals.lunch,
    ...meals.dinner,
    ...meals.snacks,
  ]);
}

export function rescaleLoggedFoodByGrams(
  item: LoggedFoodItem,
  newGrams: number,
): LoggedFoodItem {
  if (
    !Number.isFinite(newGrams) ||
    newGrams <= 0 ||
    !Number.isFinite(item.grams) ||
    item.grams <= 0
  ) {
    return item;
  }

  const factor = 100 / item.grams;
  const per100g: NutritionTotals = {
    calories: clampNonNegative(item.nutrition.calories) * factor,
    protein: clampNonNegative(item.nutrition.protein) * factor,
    carbs: clampNonNegative(item.nutrition.carbs) * factor,
    fat: clampNonNegative(item.nutrition.fat) * factor,
  };

  return {
    ...item,
    grams: newGrams,
    nutrition: scaleNutritionByGrams(per100g, newGrams),
  };
}
