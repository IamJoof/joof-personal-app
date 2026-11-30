export interface NutritionTotals {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export type FoodSource = 'usda' | 'openfoodfacts' | 'seed' | 'custom';

export interface FoodItem {
  id: string;
  name: string;
  brand?: string;
  source: FoodSource;
  per100g: NutritionTotals;
}

export interface LoggedFoodItem {
  id: string;
  foodId: string;
  name: string;
  grams: number;
  nutrition: NutritionTotals;
  loggedAt: string;
}

export interface FoodSearchResult {
  items: FoodItem[];
  isOfflineFallback: boolean;
}
