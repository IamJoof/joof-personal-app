# ADR 002: Repository Interface & Resilient LocalStorage Persistence

**Date:** 2026-11-30  
**Status:** Accepted

## Context

`joof-personal-app` is an offline-first personal tracker persisted in browser `localStorage`. In v1, components imported concrete `localStorage` functions directly, which made UI tests brittle, coupled business logic to browser globals, and left the app vulnerable to crashes from corrupted JSON or `QuotaExceededError`.

## Decision

Introduce a `HealthRepository` interface in `src/repositories/healthRepository.ts` (Dependency Inversion Principle):

```ts
export type SaveResult =
  | { ok: true }
  | { ok: false; error: 'quota_exceeded' | 'storage_error' };

export interface HealthRepository {
  getProfile(): UserProfile;
  saveProfile(profile: UserProfile): SaveResult;
  getDailyLog(dateKey: string): DailyLog;
  saveDailyLog(dateKey: string, log: DailyLog): SaveResult;
  getRecentLogs(endDateKey: string, days: number): DailyLog[];
  getCustomFoods(): FoodItem[];
  saveCustomFood(food: FoodItem): SaveResult;
}
```

Provide two implementations:
1. **`LocalStorageHealthRepository`** (production): Uses versioned keys (`joof_v2_profile`, `joof_v2_log_<YYYY-MM-DD>`, `joof_v2_custom_foods`), safely parses JSON (falling back to clean defaults for only the corrupted key without crashing), and catches `QuotaExceededError` so the UI can surface a non-blocking warning.
2. **`InMemoryHealthRepository`** (tests): Deterministic, zero-DOM repository injected into `HealthProvider` during unit and UI integration tests.

## Consequences

- **Positive:** UI and state tests run fast and deterministically with zero `localStorage` leakage between test cases.
- **Positive:** Corrupted entries or full browser storage degrade gracefully instead of crashing the app.
- **Positive:** Future migration to IndexedDB or a remote sync backend requires only a new `HealthRepository` implementation.
- **Trade-off:** Adds one small interface file and an in-memory test double, which is minimal overhead for clear decoupling.
