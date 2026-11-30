# ADR 001: Layered Clean Frontend Architecture

**Date:** 2026-11-30  
**Status:** Accepted

## Context

In v1 of `joof-personal-app`, UI components called `localStorage` helpers directly, recomputed macro and calorie totals in multiple places, and relied on a manual `refreshKey` counter hack to force view remounts after mutations. This tightly coupled presentation to storage, duplicated business math, and risked stale UI state across views.

## Decision

Adopt a strict **Layered Clean Frontend** with one-way dependencies:

```text
types -> domain -> repositories / services -> state -> components
```

- `src/types/`: Pure TypeScript models (`UserProfile`, `DailyLog`, `FoodItem`, `LoggedFoodItem`, `NutritionTotals`).
- `src/domain/`: Pure, deterministic functions with zero React, DOM, or storage imports (`calculator.ts`, `nutrition.ts`, `date.ts`).
- `src/repositories/` and `src/services/`: Boundary adapters for persistence and external food APIs.
- `src/state/`: Single reactive `HealthContext` holding `profile`, `selectedDate`, `dailyLog`, and mutation actions, paired with a memoized `useDailySummary` hook that computes all derived totals in one place.
- `src/components/`: Small, focused presentational and interactive components grouped by view (`layout`, `dashboard`, `measurer`, `analytics`, `profile`).

No external state library (Redux, Zustand) is introduced; React Context + custom hooks keep the dependency surface minimal (KISS).

## Consequences

- **Positive:** Eliminates the `refreshKey` remount hack; all views stay synchronized automatically through `HealthContext`.
- **Positive:** Domain logic is 100% pure and fast to test in isolation without jsdom or React.
- **Positive:** Single source of truth for daily calorie/macro summaries prevents drift between Dashboard, Measurer, and Analytics.
- **Trade-off:** Context updates re-render consumers subscribed to `HealthContext`; acceptable for a single-user personal tracker with small state trees, and `useDailySummary` memoizes derived calculations.
