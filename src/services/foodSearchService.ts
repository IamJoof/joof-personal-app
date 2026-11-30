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
  cacheTtlMs?: number;
  maxCacheEntries?: number;
  cooldownMs?: number;
}

const DEFAULT_TIMEOUT_MS = 2500;
const MIN_EXTERNAL_QUERY_LENGTH = 2;
const MAX_QUERY_LENGTH = 80;
const DEFAULT_CACHE_TTL_MS = 5 * 60 * 1000;
const DEFAULT_MAX_CACHE_ENTRIES = 50;
const DEFAULT_COOLDOWN_MS = 5 * 60 * 1000;

const createAbortError = (): DOMException => new DOMException('Aborted', 'AbortError');

const isRateLimitError = (error: unknown): boolean =>
  typeof error === 'object' &&
  error !== null &&
  'status' in error &&
  (error as { status?: unknown }).status === 429;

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
  const cacheTtlMs = options?.cacheTtlMs ?? DEFAULT_CACHE_TTL_MS;
  const maxCacheEntries = options?.maxCacheEntries ?? DEFAULT_MAX_CACHE_ENTRIES;
  const cooldownMs = options?.cooldownMs ?? DEFAULT_COOLDOWN_MS;

  const cache = new Map<string, { items: FoodItem[]; expiresAt: number }>();
  const providerCooldownUntil = new Map<FoodSearchProvider, number>();

  return {
    async search(
      query: string,
      customFoods: FoodItem[],
      signal?: AbortSignal,
    ): Promise<FoodSearchResult> {
      if (signal?.aborted) {
        throw createAbortError();
      }

      const trimmedQuery = query.trim().slice(0, MAX_QUERY_LENGTH);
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

      if (trimmedQuery.length < MIN_EXTERNAL_QUERY_LENGTH) {
        return {
          items: deduplicate([...customMatches, ...seedMatches]),
          isOfflineFallback: false,
        };
      }

      const now = Date.now();
      const cached = cache.get(lowerQuery);
      if (cached) {
        if (cached.expiresAt > now) {
          return {
            items: deduplicate([...customMatches, ...cached.items, ...seedMatches]),
            isOfflineFallback: false,
          };
        }
        cache.delete(lowerQuery);
      }

      const activeProviders = providers.filter((provider) => {
        const cooldownUntil = providerCooldownUntil.get(provider);
        return cooldownUntil === undefined || now >= cooldownUntil;
      });

      if (activeProviders.length === 0) {
        return {
          items: deduplicate([...customMatches, ...seedMatches]),
          isOfflineFallback: true,
        };
      }

      const settled = await Promise.allSettled(
        activeProviders.map((provider) =>
          runProviderWithTimeout(provider, trimmedQuery, timeoutMs, signal),
        ),
      );

      if (signal?.aborted) {
        throw createAbortError();
      }

      const externalItems: FoodItem[] = [];
      let succeededCount = 0;

      for (let index = 0; index < settled.length; index += 1) {
        const result = settled[index];
        const provider = activeProviders[index];
        if (result.status === 'fulfilled') {
          succeededCount += 1;
          externalItems.push(...result.value);
        } else if (isRateLimitError(result.reason) && cooldownMs > 0) {
          providerCooldownUntil.set(provider, Date.now() + cooldownMs);
        }
      }

      if (succeededCount > 0) {
        if (cacheTtlMs > 0 && maxCacheEntries > 0) {
          if (cache.size >= maxCacheEntries && !cache.has(lowerQuery)) {
            const oldestKey = cache.keys().next().value;
            if (oldestKey !== undefined) {
              cache.delete(oldestKey);
            }
          }
          cache.set(lowerQuery, {
            items: externalItems,
            expiresAt: Date.now() + cacheTtlMs,
          });
        }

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
