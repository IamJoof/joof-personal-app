# ADR 003: Strict Bonus Deficit Invariant & Local-Timezone Date Keys

**Date:** 2026-11-30  
**Status:** Accepted

## Context

Two subtle correctness issues affect nutrition trackers:
1. **Exercise eat-back inflation:** Many trackers add burned exercise calories back into the daily eating allowance, which encourages overeating when wearable/manual burn estimates are high.
2. **UTC date-shift bugs:** Using `new Date().toISOString().split('T')[0]` generates UTC dates rather than local calendar dates. For users in non-UTC timezones (e.g., UTC+8), logging breakfast in the morning or snacks late at night can silently write entries to the previous or next day.

## Decision

Enforce two strict domain invariants in `src/domain/`:

1. **Strict Bonus Deficit (`src/domain/calculator.ts`):**
   - Daily eating target is derived solely from Mifflin-St Jeor BMR, activity multiplier (TDEE), and goal adjustment (or optional custom calorie target).
   - Active exercise calories (`burnedCalories`) contribute 100% to `bonusDeficit` and are **never** added back to the daily eating allowance.
   - Invariant: `remainingCalories = Math.max(0, targetCalories - consumedCalories)`.
2. **Local-Timezone Date Keys (`src/domain/date.ts`):**
   - All `YYYY-MM-DD` date keys are built from local calendar components (`getFullYear()`, `getMonth() + 1`, `getDate()`).
   - Multi-day windows (e.g., 7-day analytics ranges) step by local calendar days so month and year boundaries stay exact in every timezone.
   - Logging actions always write to the explicitly selected `selectedDate` key, never implicitly to "today".

## Consequences

- **Positive:** Calorie budgets remain predictable and aligned with the user's strict deficit goal.
- **Positive:** Eliminates timezone midnight rollover bugs across all views and analytics charts.
- **Trade-off:** Users who prefer eating back exercise calories must adjust their custom calorie target manually rather than relying on automatic eat-back.
