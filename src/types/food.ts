export interface NutritionTotals {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export type FoodSource = 'usda' | 'openfoodfacts' | 'seed' | 'custom';

export interface ServingOption {
  id: string;
  label: string;
  grams: number;
  isEstimated: boolean;
}

export interface LoggedPortion {
  quantity: number;
  unitLabel: string;
  gramsPerUnit: number;
  isEstimated: boolean;
}

export interface FoodItem {
  id: string;
  name: string;
  brand?: string;
  source: FoodSource;
  per100g: NutritionTotals;
  servings?: ServingOption[];
}

export interface LoggedFoodItem {
  id: string;
  foodId: string;
  name: string;
  grams: number;
  nutrition: NutritionTotals;
  loggedAt: string;
  portion?: LoggedPortion;
}

export interface FoodSearchResult {
  items: FoodItem[];
  isOfflineFallback: boolean;
}
