import { describe, it, expect, vi, afterEach } from 'vitest';
import type { FoodItem } from '../types/food';
import type { FoodSearchProvider } from './foodSearchProvider';
import { SEED_FOODS } from './seedFoods';
import { usdaProvider } from './usdaProvider';
import { openFoodFactsProvider } from './openFoodFactsProvider';
import { createFoodSearchService } from './foodSearchService';

const makeFood = (
  id: string,
  name: string,
  source: FoodItem['source'],
  brand?: string,
): FoodItem => ({
  id,
  name,
  brand,
  source,
  per100g: { calories: 100, protein: 10, carbs: 10, fat: 2 },
});

describe('SEED_FOODS', () => {
  it('contains 25 staple foods with valid per100g macros and seed source', () => {
    expect(SEED_FOODS).toHaveLength(25);
    for (const item of SEED_FOODS) {
      expect(item.source).toBe('seed');
      expect(item.id.length).toBeGreaterThan(0);
      expect(item.name.length).toBeGreaterThan(0);
      expect(item.per100g.calories).toBeGreaterThanOrEqual(0);
      expect(item.per100g.protein).toBeGreaterThanOrEqual(0);
      expect(item.per100g.carbs).toBeGreaterThanOrEqual(0);
      expect(item.per100g.fat).toBeGreaterThanOrEqual(0);
    }
  });
});

describe('foodSearchService', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('skips external providers on blank/whitespace query and returns custom + seed foods', async () => {
    const providerA: FoodSearchProvider = {
      name: 'provider-a',
      search: vi.fn().mockResolvedValue([]),
    };
    const customFood = makeFood('custom-1', 'My Custom Shake', 'custom', 'Homemade');
    const duplicateSeed = makeFood('custom-2', '  chicken breast  ', 'custom');
    const service = createFoodSearchService({ providers: [providerA] });

    const result = await service.search('   ', [customFood, duplicateSeed]);

    expect(providerA.search).not.toHaveBeenCalled();
    expect(result.isOfflineFallback).toBe(false);
    expect(result.items[0]).toEqual(customFood);
    expect(result.items[1]).toEqual(duplicateSeed);
    // 2 custom + 25 seed - 1 deduplicated ("chicken breast")
    expect(result.items).toHaveLength(26);
  });

  it('merges custom, external, and seed matches deduplicating case-insensitively by trimmed name', async () => {
    const customMatch = makeFood('c-1', 'Chicken Breast', 'custom', 'My Prep');
    const usdaMatch = makeFood('u-1', '  chicken breast ', 'usda');
    const usdaUnique = makeFood('u-2', 'Grilled Chicken Thigh', 'usda');
    const offMatch = makeFood('o-1', 'GRILLED CHICKEN THIGH', 'openfoodfacts');
    const offUnique = makeFood('o-2', 'Organic Chicken Tenders', 'openfoodfacts');

    const providerA: FoodSearchProvider = {
      name: 'usda',
      search: vi.fn().mockResolvedValue([usdaMatch, usdaUnique]),
    };
    const providerB: FoodSearchProvider = {
      name: 'openfoodfacts',
      search: vi.fn().mockResolvedValue([offMatch, offUnique]),
    };

    const seedFoods = [
      makeFood('s-1', 'Chicken Breast', 'seed'),
      makeFood('s-2', 'White Rice', 'seed'),
    ];

    const service = createFoodSearchService({
      providers: [providerA, providerB],
      seedFoods,
    });

    const result = await service.search('chicken', [customMatch]);

    expect(result.isOfflineFallback).toBe(false);
    expect(result.items.map((item) => item.id)).toEqual(['c-1', 'u-2', 'o-2']);
  });

  it('returns surviving external and local results with isOfflineFallback false when one provider fails', async () => {
    const failingProvider: FoodSearchProvider = {
      name: 'failing',
      search: vi.fn().mockRejectedValue(new Error('Network down')),
    };
    const succeedingProvider: FoodSearchProvider = {
      name: 'working',
      search: vi.fn().mockResolvedValue([makeFood('w-1', 'Wild Salmon', 'openfoodfacts')]),
    };

    const service = createFoodSearchService({
      providers: [failingProvider, succeedingProvider],
      seedFoods: [makeFood('s-1', 'Salmon', 'seed')],
    });

    const result = await service.search('salmon', []);

    expect(result.isOfflineFallback).toBe(false);
    expect(result.items.map((item) => item.id)).toEqual(['w-1', 's-1']);
  });

  it('returns surviving provider results when the other provider exceeds timeout', async () => {
    vi.useFakeTimers();

    const slowProvider: FoodSearchProvider = {
      name: 'slow',
      search: vi.fn((_q, signal) => {
        return new Promise<FoodItem[]>((_resolve, reject) => {
          signal?.addEventListener('abort', () => {
            reject(new DOMException('Aborted', 'AbortError'));
          });
        });
      }),
    };
    const fastProvider: FoodSearchProvider = {
      name: 'fast',
      search: vi.fn().mockResolvedValue([makeFood('f-1', 'Almond Milk', 'usda')]),
    };

    const service = createFoodSearchService({
      providers: [slowProvider, fastProvider],
      timeoutMs: 2500,
      seedFoods: [makeFood('s-1', 'Milk', 'seed')],
    });

    const promise = service.search('milk', []);
    await vi.advanceTimersByTimeAsync(2500);
    const result = await promise;

    expect(result.isOfflineFallback).toBe(false);
    expect(result.items.map((item) => item.id)).toEqual(['f-1', 's-1']);
  });

  it('falls back to local matches (name or brand) with isOfflineFallback true when all providers fail', async () => {
    const failingA: FoodSearchProvider = {
      name: 'a',
      search: vi.fn().mockRejectedValue(new Error('500')),
    };
    const failingB: FoodSearchProvider = {
      name: 'b',
      search: vi.fn().mockRejectedValue(new Error('503')),
    };

    const customBrandMatch = makeFood('c-brand', 'Protein Bar', 'custom', 'Quest');
    const customNonMatch = makeFood('c-other', 'Oatmeal', 'custom', 'Quaker');

    const service = createFoodSearchService({
      providers: [failingA, failingB],
      seedFoods: [makeFood('s-1', 'Apple', 'seed')],
    });

    const result = await service.search('quest', [customBrandMatch, customNonMatch]);

    expect(result.isOfflineFallback).toBe(true);
    expect(result.items).toEqual([customBrandMatch]);
  });

  it('falls back to local matches with isOfflineFallback true when all providers exceed 2500ms timeout', async () => {
    vi.useFakeTimers();

    const hangingProvider = (name: string): FoodSearchProvider => ({
      name,
      search: vi.fn((_q, signal) => {
        return new Promise<FoodItem[]>((_resolve, reject) => {
          signal?.addEventListener('abort', () => {
            reject(new DOMException('Aborted', 'AbortError'));
          });
        });
      }),
    });

    const service = createFoodSearchService({
      providers: [hangingProvider('usda'), hangingProvider('off')],
      timeoutMs: 2500,
      seedFoods: [
        makeFood('s-1', 'Banana', 'seed'),
        makeFood('s-2', 'Broccoli', 'seed'),
      ],
    });

    const promise = service.search('ban', []);
    await vi.advanceTimersByTimeAsync(2500);
    const result = await promise;

    expect(result.isOfflineFallback).toBe(true);
    expect(result.items.map((item) => item.id)).toEqual(['s-1']);
  });

  it('rejects immediately with AbortError if caller signal is already aborted', async () => {
    const provider: FoodSearchProvider = {
      name: 'usda',
      search: vi.fn().mockResolvedValue([]),
    };
    const service = createFoodSearchService({ providers: [provider] });
    const controller = new AbortController();
    controller.abort();

    await expect(service.search('apple', [], controller.signal)).rejects.toMatchObject({
      name: 'AbortError',
    });
    expect(provider.search).not.toHaveBeenCalled();
  });

  it('aborts in-flight providers and rejects with AbortError when caller aborts', async () => {
    let capturedSignal: AbortSignal | undefined;
    let resolveProvider!: (items: FoodItem[]) => void;

    const slowProvider: FoodSearchProvider = {
      name: 'usda',
      search: vi.fn((_query, signal) => {
        capturedSignal = signal;
        return new Promise<FoodItem[]>((resolve) => {
          resolveProvider = resolve;
        });
      }),
    };

    const service = createFoodSearchService({ providers: [slowProvider] });
    const callerController = new AbortController();

    const searchPromise = service.search('rice', [], callerController.signal);
    callerController.abort();

    expect(capturedSignal?.aborted).toBe(true);
    // Even if a provider ignores abort and resolves late, search must reject with AbortError
    resolveProvider([makeFood('stale-1', 'Stale Rice', 'usda')]);

    await expect(searchPromise).rejects.toMatchObject({ name: 'AbortError' });
  });
});

describe('usdaProvider', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('maps USDA nutrients and clamps negative/non-finite values to 0', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        foods: [
          {
            fdcId: 12345,
            description: 'Chicken, broilers or fryers, breast',
            brandOwner: 'Farm Fresh',
            foodNutrients: [
              { nutrientNumber: '208', value: 165 },
              { nutrientNumber: '203', value: 31 },
              { nutrientNumber: '205', value: -2 },
              { nutrientNumber: '204', value: Number.NaN },
            ],
          },
        ],
      }),
    } as Response);

    const controller = new AbortController();
    const items = await usdaProvider.search('chicken', controller.signal);

    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.nal.usda.gov/fdc/v1/foods/search?api_key=DEMO_KEY&query=chicken&pageSize=10',
      { signal: controller.signal },
    );
    expect(items).toEqual([
      {
        id: 'usda-12345',
        name: 'Chicken, broilers or fryers, breast',
        brand: 'Farm Fresh',
        source: 'usda',
        per100g: { calories: 165, protein: 31, carbs: 0, fat: 0 },
      },
    ]);
  });
});

describe('openFoodFactsProvider', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('maps Open Food Facts nutriments and clamps negative/non-finite values to 0', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        products: [
          {
            code: '00112233',
            product_name: 'Greek Yogurt',
            brands: 'Fage',
            nutriments: {
              'energy-kcal_100g': 59,
              proteins_100g: 10.3,
              carbohydrates_100g: 3.6,
              fat_100g: -0.5,
            },
          },
          {
            code: '99999999',
            product_name: '   ',
            nutriments: {},
          },
        ],
      }),
    } as Response);

    const controller = new AbortController();
    const items = await openFoodFactsProvider.search('greek yogurt', controller.signal);

    expect(fetchMock).toHaveBeenCalledWith(
      'https://world.openfoodfacts.org/cgi/search.pl?search_terms=greek%20yogurt&search_simple=1&action=process&json=1&page_size=10',
      { signal: controller.signal },
    );
    expect(items).toEqual([
      {
        id: 'off-00112233',
        name: 'Greek Yogurt',
        brand: 'Fage',
        source: 'openfoodfacts',
        per100g: { calories: 59, protein: 10.3, carbs: 3.6, fat: 0 },
      },
    ]);
  });
});
