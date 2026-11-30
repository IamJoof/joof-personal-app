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

class RateLimitError extends Error {
  readonly status = 429;

  constructor(message: string) {
    super(message);
    this.name = 'RateLimitError';
  }
}

const asTrimmedString = (value: unknown): string =>
  typeof value === 'string' ? value.trim() : '';

const clampMacro = (value: unknown): number => {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    return 0;
  }
  return value;
};

const getNutrientValue = (
  nutrients: unknown,
  nutrientNumber: string,
  nutrientId: number,
): number => {
  if (!Array.isArray(nutrients)) {
    return 0;
  }
  const match = nutrients.find(
    (nutrient) =>
      nutrient !== null &&
      typeof nutrient === 'object' &&
      ((nutrient as UsdaFoodNutrient).nutrientNumber === nutrientNumber ||
        (nutrient as UsdaFoodNutrient).nutrientId === nutrientId),
  );
  return clampMacro((match as UsdaFoodNutrient | undefined)?.value);
};

export const usdaProvider: FoodSearchProvider = {
  name: 'usda',

  async search(query: string, signal?: AbortSignal): Promise<FoodItem[]> {
    const url = `${USDA_SEARCH_URL}?api_key=DEMO_KEY&query=${encodeURIComponent(query)}&pageSize=10`;
    const response = await fetch(url, { signal });

    if (response.status === 429) {
      throw new RateLimitError('USDA search rate limited with status 429');
    }

    if (!response.ok) {
      throw new Error(`USDA search failed with status ${response.status}`);
    }

    const data: unknown = await response.json();
    const foods =
      data !== null &&
      typeof data === 'object' &&
      Array.isArray((data as UsdaSearchResponse).foods)
        ? (data as UsdaSearchResponse).foods!
        : [];

    const items: FoodItem[] = [];
    for (let index = 0; index < foods.length; index += 1) {
      const food = foods[index] as unknown;
      if (!food || typeof food !== 'object') {
        continue;
      }

      const record = food as Partial<UsdaFood>;
      const name = asTrimmedString(record.description);
      if (!name) {
        continue;
      }

      const brand =
        asTrimmedString(record.brandOwner) || asTrimmedString(record.brandName) || undefined;
      const fdcId =
        typeof record.fdcId === 'number' && Number.isFinite(record.fdcId)
          ? record.fdcId
          : index;

      items.push({
        id: `usda-${fdcId}`,
        name,
        ...(brand ? { brand } : {}),
        source: 'usda',
        per100g: {
          calories: getNutrientValue(record.foodNutrients, '208', 1008),
          protein: getNutrientValue(record.foodNutrients, '203', 1003),
          carbs: getNutrientValue(record.foodNutrients, '205', 1005),
          fat: getNutrientValue(record.foodNutrients, '204', 1004),
        },
      });
    }

    return items;
  },
};
