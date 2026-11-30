# ADR 004: Food Search Fallback, Deduplication & Abort Cancellation

**Date:** 2026-11-30  
**Status:** Accepted

## Context

Food lookup relies on free public APIs (USDA FoodData Central and Open Food Facts), which can be slow, rate-limited, or unavailable when offline. In v1, concurrent searches could race so an older slow response overwrote a newer query's results, and external network failures needed cleaner fallback behavior.

## Decision

Model external food search behind an extensible `FoodSearchProvider` interface (`src/services/foodSearchProvider.ts`, Open/Closed Principle):

```ts
export interface FoodSearchProvider {
  readonly name: string;
  search(query: string, signal?: AbortSignal): Promise<FoodItem[]>;
}
```

Implement `foodSearchService.ts` as an orchestrator with:
1. **Per-provider 2.5s timeout + external `AbortSignal`:** Every provider call races against a `2500ms` timeout and cancels immediately when a newer search starts or the modal closes.
2. **Resilient parallel execution:** Providers run concurrently via `Promise.allSettled`. If one provider fails or times out, the other's results still merge cleanly.
3. **Local-first merge & deduplication:** Results are merged with user-saved custom foods and a 25-item local seed staple library (`seedFoods.ts`), deduplicated by normalized food name (preserving custom foods first).
4. **Offline fallback flag:** When all external providers fail/time out or the browser is offline, local matches are returned with `isOfflineFallback: true` so the UI shows a subtle offline indicator without blocking logging.

## Consequences

- **Positive:** Stale responses never overwrite newer search queries.
- **Positive:** The app remains 100% usable offline with instant local search results.
- **Positive:** Adding or swapping food APIs only requires implementing `FoodSearchProvider`.
- **Trade-off:** Deduplication by normalized name may collapse similarly named branded variants; keeping custom foods highest priority ensures user-defined entries are never hidden.
