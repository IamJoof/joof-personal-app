import type { FoodItem, ServingOption } from '../types/food';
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
  serving_quantity?: number | string;
  serving_size?: string;
  nutriments?: OpenFoodFactsNutriments;
}

interface OpenFoodFactsResponse {
  products?: OpenFoodFactsProduct[];
}

const OPEN_FOOD_FACTS_SEARCH_URL = 'https://world.openfoodfacts.org/cgi/search.pl';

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

const MAX_SERVING_GRAMS = 2000;

const parsePositiveServingGrams = (value: unknown): number | null => {
  const num =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && value.trim().length > 0
        ? Number(value)
        : Number.NaN;
  if (!Number.isFinite(num) || num <= 0 || num > MAX_SERVING_GRAMS) {
    return null;
  }
  return num;
};

const extractOffServings = (record: Partial<OpenFoodFactsProduct>): ServingOption[] | undefined => {
  const grams = parsePositiveServingGrams(record.serving_quantity);
  if (grams === null) {
    return undefined;
  }

  const label = asTrimmedString(record.serving_size) || 'serving';
  return [
    {
      id: 'off-serving',
      label,
      grams,
      isEstimated: false,
    },
  ];
};

export const openFoodFactsProvider: FoodSearchProvider = {
  name: 'openfoodfacts',

  async search(query: string, signal?: AbortSignal): Promise<FoodItem[]> {
    const url = `${OPEN_FOOD_FACTS_SEARCH_URL}?search_terms=${encodeURIComponent(query)}&search_simple=1&action=process&json=1&page_size=10`;
    const response = await fetch(url, { signal });

    if (response.status === 429) {
      throw new RateLimitError('Open Food Facts search rate limited with status 429');
    }

    if (!response.ok) {
      throw new Error(`Open Food Facts search failed with status ${response.status}`);
    }

    const data: unknown = await response.json();
    const products =
      data !== null &&
      typeof data === 'object' &&
      Array.isArray((data as OpenFoodFactsResponse).products)
        ? (data as OpenFoodFactsResponse).products!
        : [];

    const items: FoodItem[] = [];
    for (let index = 0; index < products.length; index += 1) {
      const product = products[index] as unknown;
      if (!product || typeof product !== 'object') {
        continue;
      }

      const record = product as Partial<OpenFoodFactsProduct>;
      const name = asTrimmedString(record.product_name);
      if (!name) {
        continue;
      }

      const brand = asTrimmedString(record.brands) || undefined;
      const nutriments =
        record.nutriments && typeof record.nutriments === 'object'
          ? record.nutriments
          : undefined;
      const code = asTrimmedString(record.code) || String(index);

      const servings = extractOffServings(record);

      items.push({
        id: `off-${code}`,
        name,
        ...(brand ? { brand } : {}),
        source: 'openfoodfacts',
        per100g: {
          calories: clampMacro(nutriments?.['energy-kcal_100g']),
          protein: clampMacro(nutriments?.proteins_100g),
          carbs: clampMacro(nutriments?.carbohydrates_100g),
          fat: clampMacro(nutriments?.fat_100g),
        },
        ...(servings ? { servings } : {}),
      });
    }

    return items;
  },
};
