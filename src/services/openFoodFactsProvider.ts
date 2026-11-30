import type { FoodItem } from '../types/food';
import type { FoodSearchProvider } from './foodSearchProvider';

interface OpenFoodFactsNutriments {
  'energy-kcal_100g'?: number;
  proteins_100g?: number;
  carbohydrates_100g?: number;
  fat_100g?: number;
}

interface OpenFoodFactsProduct {
  code?: string;
  product_name?: string;
  brands?: string;
  nutriments?: OpenFoodFactsNutriments;
}

interface OpenFoodFactsResponse {
  products?: OpenFoodFactsProduct[];
}

const OPEN_FOOD_FACTS_SEARCH_URL = 'https://world.openfoodfacts.org/cgi/search.pl';

const clampMacro = (value: unknown): number => {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    return 0;
  }
  return value;
};

export const openFoodFactsProvider: FoodSearchProvider = {
  name: 'openfoodfacts',

  async search(query: string, signal?: AbortSignal): Promise<FoodItem[]> {
    const url = `${OPEN_FOOD_FACTS_SEARCH_URL}?search_terms=${encodeURIComponent(query)}&search_simple=1&action=process&json=1&page_size=10`;
    const response = await fetch(url, { signal });

    if (!response.ok) {
      throw new Error(`Open Food Facts search failed with status ${response.status}`);
    }

    const data = (await response.json()) as OpenFoodFactsResponse;
    const products = Array.isArray(data.products) ? data.products : [];

    const items: FoodItem[] = [];
    for (let index = 0; index < products.length; index += 1) {
      const product = products[index];
      const name = product.product_name?.trim();
      if (!name) {
        continue;
      }

      const brand = product.brands?.trim() || undefined;
      const nutriments = product.nutriments;

      items.push({
        id: `off-${product.code ?? index}`,
        name,
        ...(brand ? { brand } : {}),
        source: 'openfoodfacts',
        per100g: {
          calories: clampMacro(nutriments?.['energy-kcal_100g']),
          protein: clampMacro(nutriments?.proteins_100g),
          carbs: clampMacro(nutriments?.carbohydrates_100g),
          fat: clampMacro(nutriments?.fat_100g),
        },
      });
    }

    return items;
  },
};
