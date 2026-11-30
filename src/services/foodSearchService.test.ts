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
  it('contains 25 staple foods with valid per100g macros, verified servings, and seed source', () => {
    expect(SEED_FOODS).toHaveLength(25);
    for (const item of SEED_FOODS) {
      expect(item.source).toBe('seed');
      expect(item.id.length).toBeGreaterThan(0);
      expect(item.name.length).toBeGreaterThan(0);
      expect(item.per100g.calories).toBeGreaterThanOrEqual(0);
      expect(item.per100g.protein).toBeGreaterThanOrEqual(0);
      expect(item.per100g.carbs).toBeGreaterThanOrEqual(0);
      expect(item.per100g.fat).toBeGreaterThanOrEqual(0);
      expect(item.servings).toBeDefined();
      expect(item.servings!.length).toBeGreaterThan(0);
      for (const serving of item.servings!) {
        expect(serving.id.length).toBeGreaterThan(0);
        expect(serving.label.length).toBeGreaterThan(0);
        expect(serving.grams).toBeGreaterThan(0);
        expect(serving.isEstimated).toBe(false);
      }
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

  it('skips external providers for 1-character queries and returns local matches with isOfflineFallback false', async () => {
    const provider: FoodSearchProvider = {
      name: 'usda',
      search: vi.fn().mockResolvedValue([makeFood('u-1', 'Apple Pie', 'usda')]),
    };
    const customFood = makeFood('c-1', 'Almond Butter', 'custom');
    const service = createFoodSearchService({
      providers: [provider],
      seedFoods: [
        makeFood('s-1', 'Apple', 'seed'),
        makeFood('s-2', 'Broccoli', 'seed'),
      ],
    });

    const result = await service.search('a', [customFood]);

    expect(provider.search).not.toHaveBeenCalled();
    expect(result.isOfflineFallback).toBe(false);
    expect(result.items.map((item) => item.id)).toEqual(['c-1', 's-1']);
  });

  it('caps queries longer than 80 characters to 80 characters before calling providers', async () => {
    const provider: FoodSearchProvider = {
      name: 'usda',
      search: vi.fn().mockResolvedValue([]),
    };
    const service = createFoodSearchService({
      providers: [provider],
      seedFoods: [],
    });

    const longQuery = 'a'.repeat(120);
    await service.search(longQuery, []);

    expect(provider.search).toHaveBeenCalledTimes(1);
    const [passedQuery] = (provider.search as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(passedQuery).toBe('a'.repeat(80));
    expect(passedQuery).toHaveLength(80);
  });

  it('returns cached external results for repeated identical queries within TTL without calling providers again', async () => {
    vi.useFakeTimers();
    const provider: FoodSearchProvider = {
      name: 'usda',
      search: vi.fn().mockResolvedValue([makeFood('u-1', 'Wild Salmon', 'usda')]),
    };
    const service = createFoodSearchService({
      providers: [provider],
      seedFoods: [makeFood('s-1', 'Salmon', 'seed')],
      cacheTtlMs: 60_000,
    });

    const first = await service.search('Salmon', []);
    expect(provider.search).toHaveBeenCalledTimes(1);
    expect(first.items.map((item) => item.id)).toEqual(['u-1', 's-1']);

    const newCustom = makeFood('c-1', 'Smoked Salmon', 'custom');
    const second = await service.search('  salmon  ', [newCustom]);
    expect(provider.search).toHaveBeenCalledTimes(1);
    expect(second.isOfflineFallback).toBe(false);
    expect(second.items.map((item) => item.id)).toEqual(['c-1', 'u-1', 's-1']);
  });

  it('puts a provider into cooldown on HTTP 429 and skips it until cooldown expires', async () => {
    vi.useFakeTimers();
    const rateLimitError = Object.assign(new Error('Too Many Requests'), { status: 429 });

    const rateLimitedProvider: FoodSearchProvider = {
      name: 'usda',
      search: vi
        .fn()
        .mockRejectedValueOnce(rateLimitError)
        .mockResolvedValue([makeFood('u-1', 'Recovered Chicken', 'usda')]),
    };
    const healthyProvider: FoodSearchProvider = {
      name: 'openfoodfacts',
      search: vi.fn().mockResolvedValue([makeFood('o-1', 'OFF Chicken', 'openfoodfacts')]),
    };

    const service = createFoodSearchService({
      providers: [rateLimitedProvider, healthyProvider],
      seedFoods: [],
      cooldownMs: 30_000,
      cacheTtlMs: 0,
    });

    // First call triggers 429 on rateLimitedProvider
    const first = await service.search('chicken', []);
    expect(rateLimitedProvider.search).toHaveBeenCalledTimes(1);
    expect(healthyProvider.search).toHaveBeenCalledTimes(1);
    expect(first.items.map((item) => item.id)).toEqual(['o-1']);

    // Second call during cooldown skips rateLimitedProvider
    await vi.advanceTimersByTimeAsync(15_000);
    await service.search('turkey', []);
    expect(rateLimitedProvider.search).toHaveBeenCalledTimes(1);
    expect(healthyProvider.search).toHaveBeenCalledTimes(2);

    // After cooldown expires, rateLimitedProvider is called again
    await vi.advanceTimersByTimeAsync(15_000);
    const afterCooldown = await service.search('beef', []);
    expect(rateLimitedProvider.search).toHaveBeenCalledTimes(2);
    expect(afterCooldown.items.map((item) => item.id)).toEqual(['u-1', 'o-1']);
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

  it('throws a 429 rate-limit error when USDA responds with HTTP 429', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
      status: 429,
    } as Response);

    await expect(usdaProvider.search('chicken')).rejects.toMatchObject({ status: 429 });
  });

  it('ignores malformed USDA food entries and non-array nutrients safely', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        foods: [
          null,
          'bad-entry',
          { fdcId: 1, description: 123, foodNutrients: 'not-an-array' },
          { fdcId: 2, description: '  Valid Oats ', brandOwner: 456, foodNutrients: null },
        ],
      }),
    } as Response);

    const items = await usdaProvider.search('oats');
    expect(items).toEqual([
      {
        id: 'usda-2',
        name: 'Valid Oats',
        source: 'usda',
        per100g: { calories: 0, protein: 0, carbs: 0, fat: 0 },
      },
    ]);
  });

  it('extracts valid USDA serving metadata and ignores unsupported units or out-of-range sizes', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        foods: [
          {
            fdcId: 101,
            description: 'Rolled Oats',
            servingSize: 40,
            servingSizeUnit: 'g',
            householdServingFullText: '1/2 cup',
            foodNutrients: [{ nutrientNumber: '208', value: 389 }],
          },
          {
            fdcId: 102,
            description: 'Almond Milk',
            servingSize: 240,
            servingSizeUnit: 'MLT',
            foodNutrients: [{ nutrientNumber: '208', value: 15 }],
          },
          {
            fdcId: 103,
            description: 'Invalid Unit Food',
            servingSize: 2,
            servingSizeUnit: 'oz',
            householdServingFullText: '2 oz',
            foodNutrients: [],
          },
          {
            fdcId: 104,
            description: 'Huge Serving Food',
            servingSize: 5000,
            servingSizeUnit: 'g',
            foodNutrients: [],
          },
        ],
      }),
    } as Response);

    const items = await usdaProvider.search('oats');

    expect(items[0].servings).toEqual([
      { id: 'usda-serving', label: '1/2 cup', grams: 40, isEstimated: false },
    ]);
    expect(items[1].servings).toEqual([
      { id: 'usda-serving', label: 'serving', grams: 240, isEstimated: false },
    ]);
    expect(items[2].servings).toBeUndefined();
    expect(items[3].servings).toBeUndefined();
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

  it('throws a 429 rate-limit error when Open Food Facts responds with HTTP 429', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
      status: 429,
    } as Response);

    await expect(openFoodFactsProvider.search('yogurt')).rejects.toMatchObject({ status: 429 });
  });

  it('ignores malformed Open Food Facts product entries safely', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        products: [
          null,
          42,
          { code: 123, product_name: 999 },
          { code: 'abc', product_name: '  Plain Kefir  ', brands: 999, nutriments: null },
        ],
      }),
    } as Response);

    const items = await openFoodFactsProvider.search('kefir');
    expect(items).toEqual([
      {
        id: 'off-abc',
        name: 'Plain Kefir',
        source: 'openfoodfacts',
        per100g: { calories: 0, protein: 0, carbs: 0, fat: 0 },
      },
    ]);
  });

  it('extracts valid Open Food Facts serving metadata and ignores invalid quantities', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        products: [
          {
            code: '111',
            product_name: 'Granola Bar',
            serving_quantity: 35,
            serving_size: '1 bar (35 g)',
            nutriments: { 'energy-kcal_100g': 420 },
          },
          {
            code: '222',
            product_name: 'Plain Milk',
            serving_quantity: 250,
            nutriments: { 'energy-kcal_100g': 61 },
          },
          {
            code: '333',
            product_name: 'Bad Serving',
            serving_quantity: 2500,
            serving_size: 'huge',
            nutriments: {},
          },
          {
            code: '444',
            product_name: 'Zero Serving',
            serving_quantity: 0,
            serving_size: 'none',
            nutriments: {},
          },
        ],
      }),
    } as Response);

    const items = await openFoodFactsProvider.search('bar');

    expect(items[0].servings).toEqual([
      { id: 'off-serving', label: '1 bar (35 g)', grams: 35, isEstimated: false },
    ]);
    expect(items[1].servings).toEqual([
      { id: 'off-serving', label: 'serving', grams: 250, isEstimated: false },
    ]);
    expect(items[2].servings).toBeUndefined();
    expect(items[3].servings).toBeUndefined();
  });
});
