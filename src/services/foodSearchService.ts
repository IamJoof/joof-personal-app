import type { FoodItem, FoodSearchResult } from '../types/food';
import type { FoodSearchProvider } from './foodSearchProvider';
import { openFoodFactsProvider } from './openFoodFactsProvider';
import { SEED_FOODS } from './seedFoods';
import { usdaProvider } from './usdaProvider';

export interface FoodSearchService {
  search(
    query: string,
    customFoods: FoodItem[],
    signal?: AbortSignal,
  ): Promise<FoodSearchResult>;
}

export interface FoodSearchServiceOptions {
  providers?: FoodSearchProvider[];
  timeoutMs?: number;
  seedFoods?: FoodItem[];
}

const DEFAULT_TIMEOUT_MS = 2500;

const createAbortError = (): DOMException => new DOMException('Aborted', 'AbortError');

const deduplicate = (items: FoodItem[]): FoodItem[] => {
  const seen = new Set<string>();
  const unique: FoodItem[] = [];

  for (const item of items) {
    const key = item.name.trim().toLowerCase();
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    unique.push(item);
  }

  return unique;
};

const matchesLocalQuery = (item: FoodItem, lowerQuery: string): boolean => {
  if (item.name.toLowerCase().includes(lowerQuery)) {
    return true;
  }
  return item.brand ? item.brand.toLowerCase().includes(lowerQuery) : false;
};

const runProviderWithTimeout = async (
  provider: FoodSearchProvider,
  query: string,
  timeoutMs: number,
  callerSignal?: AbortSignal,
): Promise<FoodItem[]> => {
  const controller = new AbortController();

  const onCallerAbort = (): void => {
    controller.abort();
  };

  if (callerSignal) {
    if (callerSignal.aborted) {
      controller.abort();
    } else {
      callerSignal.addEventListener('abort', onCallerAbort, { once: true });
    }
  }

  let abortListener: (() => void) | undefined;
  const abortPromise = new Promise<never>((_resolve, reject) => {
    if (controller.signal.aborted) {
      reject(createAbortError());
      return;
    }
    abortListener = () => {
      reject(createAbortError());
    };
    controller.signal.addEventListener('abort', abortListener, { once: true });
  });

  const timer = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  try {
    return await Promise.race([provider.search(query, controller.signal), abortPromise]);
  } finally {
    clearTimeout(timer);
    if (callerSignal) {
      callerSignal.removeEventListener('abort', onCallerAbort);
    }
    if (abortListener) {
      controller.signal.removeEventListener('abort', abortListener);
    }
  }
};

export function createFoodSearchService(
  options?: FoodSearchServiceOptions,
): FoodSearchService {
  const providers = options?.providers ?? [usdaProvider, openFoodFactsProvider];
  const timeoutMs = options?.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const seedFoods = options?.seedFoods ?? SEED_FOODS;

  return {
    async search(
      query: string,
      customFoods: FoodItem[],
      signal?: AbortSignal,
    ): Promise<FoodSearchResult> {
      if (signal?.aborted) {
        throw createAbortError();
      }

      const trimmedQuery = query.trim();
      if (trimmedQuery.length === 0) {
        return {
          items: deduplicate([...customFoods, ...seedFoods]),
          isOfflineFallback: false,
        };
      }

      const lowerQuery = trimmedQuery.toLowerCase();
      const customMatches = customFoods.filter((item) =>
        matchesLocalQuery(item, lowerQuery),
      );
      const seedMatches = seedFoods.filter((item) =>
        matchesLocalQuery(item, lowerQuery),
      );

      const settled = await Promise.allSettled(
        providers.map((provider) =>
          runProviderWithTimeout(provider, trimmedQuery, timeoutMs, signal),
        ),
      );

      if (signal?.aborted) {
        throw createAbortError();
      }

      const externalItems: FoodItem[] = [];
      let succeededCount = 0;

      for (const result of settled) {
        if (result.status === 'fulfilled') {
          succeededCount += 1;
          externalItems.push(...result.value);
        }
      }

      if (succeededCount > 0) {
        return {
          items: deduplicate([...customMatches, ...externalItems, ...seedMatches]),
          isOfflineFallback: false,
        };
      }

      return {
        items: deduplicate([...customMatches, ...seedMatches]),
        isOfflineFallback: true,
      };
    },
  };
}

export const defaultFoodSearchService: FoodSearchService = createFoodSearchService();
