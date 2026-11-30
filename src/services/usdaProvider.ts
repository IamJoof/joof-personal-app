import type { FoodItem } from '../types/food';
import type { FoodSearchProvider } from './foodSearchProvider';

interface UsdaFoodNutrient {
  nutrientNumber?: string;
  nutrientId?: number;
  value?: number;
}

interface UsdaFood {
  fdcId: number;
  description?: string;
  brandOwner?: string;
  brandName?: string;
  foodNutrients?: UsdaFoodNutrient[];
}

interface UsdaSearchResponse {
  foods?: UsdaFood[];
}

const USDA_SEARCH_URL = 'https://api.nal.usda.gov/fdc/v1/foods/search';

const clampMacro = (value: unknown): number => {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    return 0;
  }
  return value;
};

const getNutrientValue = (
  nutrients: UsdaFoodNutrient[] | undefined,
  nutrientNumber: string,
  nutrientId: number,
): number => {
  if (!nutrients) {
    return 0;
  }
  const match = nutrients.find(
    (nutrient) =>
      nutrient.nutrientNumber === nutrientNumber || nutrient.nutrientId === nutrientId,
  );
  return clampMacro(match?.value);
};

export const usdaProvider: FoodSearchProvider = {
  name: 'usda',

  async search(query: string, signal?: AbortSignal): Promise<FoodItem[]> {
    const url = `${USDA_SEARCH_URL}?api_key=DEMO_KEY&query=${encodeURIComponent(query)}&pageSize=10`;
    const response = await fetch(url, { signal });

    if (!response.ok) {
      throw new Error(`USDA search failed with status ${response.status}`);
    }

    const data = (await response.json()) as UsdaSearchResponse;
    const foods = Array.isArray(data.foods) ? data.foods : [];

    const items: FoodItem[] = [];
    for (const food of foods) {
      const name = food.description?.trim();
      if (!name) {
        continue;
      }

      const brand = food.brandOwner?.trim() || food.brandName?.trim() || undefined;
      items.push({
        id: `usda-${food.fdcId}`,
        name,
        ...(brand ? { brand } : {}),
        source: 'usda',
        per100g: {
          calories: getNutrientValue(food.foodNutrients, '208', 1008),
          protein: getNutrientValue(food.foodNutrients, '203', 1003),
          carbs: getNutrientValue(food.foodNutrients, '205', 1005),
          fat: getNutrientValue(food.foodNutrients, '204', 1004),
        },
      });
    }

    return items;
  },
};
