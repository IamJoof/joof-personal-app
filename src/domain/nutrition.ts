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

export interface MacroTargets {
  protein: number;
  carbs: number;
  fat: number;
}

export function calculateMacroTargets(targetCalories: number): MacroTargets {
  if (!Number.isFinite(targetCalories) || targetCalories <= 0) {
    return { protein: 0, carbs: 0, fat: 0 };
  }

  return {
    protein: Math.round((targetCalories * 0.3) / 4),
    carbs: Math.round((targetCalories * 0.4) / 4),
    fat: Math.round((targetCalories * 0.3) / 9),
  };
}

export interface DailySpotlight {
  hasEntries: boolean;
  focusMacro: {
    label: 'Protein' | 'Carbs' | 'Fat';
    remainingGrams: number;
    completionPct: number;
    targetGrams: number;
    consumedGrams: number;
  };
  topSource: { name: string; calories: number; protein: number } | null;
}

export function computeDailySpotlight(
  meals: DailyMeals,
  consumed: NutritionTotals,
  targetCalories: number,
): DailySpotlight {
  const targets = calculateMacroTargets(targetCalories);
  const allItems: LoggedFoodItem[] = [
    ...meals.breakfast,
    ...meals.lunch,
    ...meals.dinner,
    ...meals.snacks,
  ];
  const hasEntries = allItems.length > 0;

  const macroSpecs: Array<{
    label: 'Protein' | 'Carbs' | 'Fat';
    consumed: number;
    target: number;
  }> = [
    { label: 'Protein', consumed: clampNonNegative(consumed.protein), target: targets.protein },
    { label: 'Carbs', consumed: clampNonNegative(consumed.carbs), target: targets.carbs },
    { label: 'Fat', consumed: clampNonNegative(consumed.fat), target: targets.fat },
  ];

  const macroCandidates = macroSpecs.map((spec) => {
    const consumedGrams = Math.round(spec.consumed);
    const remainingGrams = Math.max(0, Math.round(spec.target - spec.consumed));
    const completionPct =
      spec.target > 0 ? Math.min(100, Math.round((spec.consumed / spec.target) * 100)) : 0;

    return {
      label: spec.label,
      remainingGrams,
      completionPct,
      targetGrams: spec.target,
      consumedGrams,
    };
  });

  let focusMacro = macroCandidates[0];
  for (let i = 1; i < macroCandidates.length; i += 1) {
    if (macroCandidates[i].completionPct < focusMacro.completionPct) {
      focusMacro = macroCandidates[i];
    }
  }

  let topItem: LoggedFoodItem | null = null;
  let maxCalories = -1;
  for (const item of allItems) {
    const calories = clampNonNegative(item.nutrition.calories);
    if (calories > maxCalories) {
      maxCalories = calories;
      topItem = item;
    }
  }

  const topSource = topItem
    ? {
        name: topItem.name,
        calories: Math.round(clampNonNegative(topItem.nutrition.calories)),
        protein: round1(clampNonNegative(topItem.nutrition.protein)),
      }
    : null;

  return {
    hasEntries,
    focusMacro,
    topSource,
  };
}
