# Joof Personal App v2 — Design Specification

**Date:** 2026-11-30  
**Status:** Approved  
**Branch Strategy:** Tag current `main` as `v1.0.0`; build v2 from scratch on a clean `v2` branch.

---

## 1. Purpose & Goals

1. **Product Goal:** Rebuild `joof-personal-app` from scratch as a clean, offline-first personal nutrition and health tracking Progressive Web Application (PWA) for personal daily use.
2. **Learning Goal:** Learn and document an end-to-end AI-agent build workflow from zero while maintaining full engineering control.
3. **Review Authority:** The human owner is the **final reviewer** at every milestone gate. No milestone advances without explicit human approval.
4. **Engineering Principles:** Strictly apply **KISS, DRY, and SOLID**. Reject speculative abstractions, unnecessary libraries, and overengineering.
5. **Documentation Goal:** Document architecture, decisions, implementation plans, milestone reviews, and the AI-agent workflow inside `docs/` on the `v2` branch.

---

## 2. Git & Attribution Policy

- **Repository Strategy:**
  - Preserve v1 untouched by tagging current `main` as `v1.0.0`.
  - Create a clean `v2` branch for the rebuild.
  - Replace `main` with `v2` only after the owner reviews and approves the completed v2 build.
- **Commit Attribution Rule (Strict):**
  - **No AI attribution** anywhere in git commits, commit trailers, or worktree metadata (no `Co-authored-by` AI trailers, no "Generated with/by AI" footers).
  - All commits use only the user's configured git author/committer identity.
  - This rule is enforced in every subagent prompt and verified during pre-review.

---

## 3. Tech Stack & Deployment

- **Framework:** React 19 + TypeScript (strict mode)
- **Bundler:** Vite 6
- **Styling:** Tailwind CSS (mobile-first soft pastel card UI)
- **Icons & Charts:** Lucide React, Recharts
- **Testing:** Vitest + React Testing Library + jsdom
- **State Management:** React Context + custom hooks (no external state library)
- **Persistence:** Browser `localStorage` behind a `HealthRepository` interface
- **Deployment:** Static site on Render (`render.yaml` with SPA rewrite `/* -> /index.html`)

---

## 4. Functional Scope (v1 Feature Parity + Clean Fixes)

### Core Features
1. **Precision Food & Calorie Measurer:**
   - Measure intake by exact gram weight (interactive slider + numeric input + presets: `50g`, `100g`, `150g`, `200g`).
   - Live-computed macros (calories, protein, carbs, fats) and remaining daily budget preview.
   - Support adding custom foods cached locally for reuse.
2. **Dual External Food Search with Offline Fallback:**
   - Query USDA FoodData Central and Open Food Facts with a `2.5s` timeout per request.
   - Merge and deduplicate with local custom foods and a 25-item local seed staple library.
   - Gracefully fall back to local results when offline or timed out, displaying a subtle offline indicator.
3. **Scientific BMI & Metabolic Calibration:**
   - Mifflin-St Jeor BMR calculation.
   - Activity multipliers for TDEE (`sedentary`, `light`, `moderate`, `active`, `very_active`).
   - WHO BMI categorization and healthy target weight range.
   - Goal-based calorie budget (`lose`, `maintain`, `gain`) with optional custom calorie target override.
4. **Strict Bonus Deficit Engine:**
   - Active exercise calories contribute 100% to a bonus deficit and are **never** added back to daily eating allowance.
   - Invariant: `remaining_calories = max(0, target_calories - consumed_calories)`.
5. **Daily Dashboard:**
   - Date selector (defaults to local today, allows viewing/logging prior dates).
   - 2x2 overview metric tiles: Calories, Water (`+250ml` quick-add), Scale Weight, Burned Exercise.
   - Categorized meal logs (`breakfast`, `lunch`, `dinner`, `snacks`) with add/remove support.
6. **7-Day Analytics & Trajectory:**
   - 7-day intake vs. target chart, macronutrient completion rings, and BMI/weight trajectory view.
7. **Profile Settings & PWA Support:**
   - Editable biometric profile, activity level, goal type, custom calorie target, and daily water target.
   - Web app manifest and icons for mobile/desktop home screen installation.

### Concrete v1 Issues Fixed in v2
- **Eliminate `refreshKey` remount hack:** Replace manual counter re-renders with a single reactive `HealthContext`.
- **Single source of truth for totals:** Compute consumed/remaining calories and macros once in `domain/nutrition.ts` + `useDailySummary.ts`.
- **Local-timezone safe dates:** Build `YYYY-MM-DD` keys from local calendar date (`getFullYear`, `getMonth`, `getDate`) instead of `toISOString().split('T')[0]`.
- **Cancellable food search:** Use `AbortController` so slow responses never overwrite newer search queries.
- **Storage resilience:** Handle corrupted JSON and `QuotaExceededError` gracefully without crashing.

---

## 5. Architecture & Folder Structure

Layered Clean Frontend — strict separation of concerns with one-way dependencies (`components -> state -> domain / repositories / services`).

```text
src/
├── types/
│   ├── health.ts              # UserProfile, DailyLog, MealType, Metric models
│   └── food.ts                # FoodItem, LoggedFoodItem, NutritionTotals, SearchResult
├── domain/                    # Pure functions — zero React, DOM, or storage imports
│   ├── calculator.ts          # BMR, TDEE, BMI, calorie budget, strict bonus deficit
│   ├── nutrition.ts           # Gram scaling, meal & daily macro aggregation
│   └── date.ts                # Local-timezone YYYY-MM-DD formatting & N-day windows
├── repositories/              # Persistence boundary (Dependency Inversion)
│   ├── healthRepository.ts              # Interface definition
│   └── localStorageHealthRepository.ts  # localStorage impl (versioned + safe parse)
├── services/                  # External APIs & offline fallback (Open/Closed)
│   ├── foodSearchProvider.ts            # Provider interface: search(query, signal)
│   ├── usdaProvider.ts                  # USDA FoodData Central adapter
│   ├── openFoodFactsProvider.ts         # Open Food Facts adapter
│   ├── foodSearchService.ts             # Timeout, fallback, deduplication orchestrator
│   └── seedFoods.ts                     # 25 local staple foods
├── state/                     # Reactive state layer
│   ├── HealthContext.tsx                # Holds profile, selectedDate, dailyLog, actions
│   └── useDailySummary.ts               # Memoized derived totals & remaining budget
├── components/                # Small, focused UI components grouped by view
│   ├── layout/                # AppShell, BottomNav
│   ├── dashboard/             # Dashboard, MetricTile, MealSection, QuickLogModal
│   ├── measurer/              # FoodMeasurerModal, FoodSearchList, PortionControl
│   ├── analytics/             # AnalyticsView, IntakeChart, MacroRings
│   └── profile/               # ProfileSettings
├── App.tsx
├── main.tsx
└── index.css
```

### Core Interfaces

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

export interface FoodSearchProvider {
  readonly name: string;
  search(query: string, signal?: AbortSignal): Promise<FoodItem[]>;
}
```

---

## 6. Data Flow, Error Handling & Edge Cases

### Data Flow
1. User triggers an action (log meal item, remove meal item, add water, update weight/exercise, edit profile, switch date).
2. `HealthContext` validates/normalizes inputs via `domain/`, persists through `HealthRepository`, and updates React state synchronously.
3. `useDailySummary` computes derived metrics (BMR, TDEE, target, consumed, remaining, macros, bonus deficit) in one place.
4. All views (`Dashboard`, `FoodMeasurerModal`, `AnalyticsView`, `ProfileSettings`) read from `HealthContext` / `useDailySummary` and stay consistent without remounting.

### Error Handling & Guardrails
- **Date-scoped logging:** Adding a meal or metric always writes to `selectedDate`, never implicitly to today when viewing a past date.
- **Input validation:** Domain helpers and forms reject `NaN`, negative quantities, and out-of-range biometrics (e.g., `grams <= 0`, `height <= 0`, `weight <= 0`, `age <= 0`).
- **Search cancellation & timeouts:** Debounced UI search passes an `AbortSignal`; external calls abort after `2.5s` or when a newer query starts. If one external provider fails, the other's results still merge cleanly; if both fail or offline, local seed + custom foods are returned with `isOfflineFallback: true`.
- **Storage safety:** Corrupted JSON in `localStorage` resets only the corrupted key to safe defaults without crashing. `QuotaExceededError` is caught and surfaced as a non-blocking banner warning.

---

## 7. Testing Strategy (TDD)

Every task follows **Red → Green → Refactor**:
1. **Domain Unit Tests (`src/domain/*.test.ts`):**
   - Mifflin-St Jeor BMR (male/female), TDEE multipliers, WHO BMI brackets, strict bonus deficit invariant, gram scaling, macro aggregation, local-timezone date formatting, 7-day range across month/year boundaries, invalid input handling.
2. **Repository & Service Tests (`src/repositories/*.test.ts`, `src/services/*.test.ts`):**
   - Versioned persistence round-trips, corrupted JSON recovery, `QuotaExceededError` handling.
   - Food search timeout, `AbortSignal` cancellation, partial provider failure, deduplication, offline fallback.
3. **UI & Integration Tests (`src/components/**/*.test.tsx`, `src/App.test.tsx`):**
   - Uses an in-memory `HealthRepository` test double (no brittle `localStorage` coupling).
   - Verifies end-to-end flows: searching/measuring/logging food updates Dashboard and Analytics; switching dates logs to the selected date; exercise never increases remaining food calories.

---

## 8. Documentation System (`docs/` on `v2`)

```text
docs/
├── spec.md                    # This approved design specification
├── plan.md                    # Detailed milestone & task implementation plan
├── agent-playbook.md          # Learning log: agent prompts, scoping, verification & lessons
├── adr/                       # Short Architecture Decision Records
│   ├── 001-layered-clean-frontend.md
│   ├── 002-repository-interface-localstorage.md
│   ├── 003-strict-bonus-deficit-and-local-dates.md
│   └── 004-food-search-fallback-and-abort.md
└── reviews/                   # Final-reviewer milestone sign-off briefs & checklists
    ├── milestone-1-foundation.md
    ├── milestone-2-data-and-search.md
    ├── milestone-3-core-ui.md
    └── milestone-4-analytics-and-pwa.md
```

---

## 9. AI-Agent Workflow & 4 Milestone Review Gates

### Milestones
1. **Milestone 1 — Clean v2 Foundation & Domain Engine:**
   - Tag `v1.0.0` on `main`, create clean `v2` branch, commit `docs/spec.md`, `docs/plan.md`, initial ADRs, and scaffold React + TS + Vite + Tailwind + Vitest.
   - Implement `src/types/*` and `src/domain/*` (`calculator`, `nutrition`, `date`) with full TDD unit tests.
2. **Milestone 2 — Persistence, Food Search & Reactive State:**
   - Implement `HealthRepository` + `LocalStorageHealthRepository`, `foodSearchService` (USDA + Open Food Facts + seed/custom fallback + `AbortSignal`), and `HealthContext` + `useDailySummary` with full tests.
3. **Milestone 3 — Core UI (Dashboard & Food Measurer):**
   - Implement `AppShell`, `BottomNav`, `Dashboard`, `MetricTile`, `MealSection`, `QuickLogModal`, and `FoodMeasurerModal` (slider, presets, search, custom food creation) with UI integration tests.
4. **Milestone 4 — Analytics, Profile Settings, PWA & Release Check:**
   - Implement `AnalyticsView`, `ProfileSettings`, PWA manifest/icons, `render.yaml`, updated `README.md`, and complete final verification (`npm test` + `npm run build`).

### Per-Milestone Execution Loop (Implementer → Checker → Human Final Reviewer)
1. **Implementer Subagent (TDD):** A fresh implementer subagent handles one scoped task at a time (write failing test → minimal implementation → passing test → atomic commit with **user-only git attribution**).
2. **Dedicated Checker / Verifier Subagent (Specialized Role):** After implementation, a separate specialized **Verifier Subagent** independently validates that the work actually works as expected — never taking the implementer's claims at face value:
   - Runs `npm test` and `npm run build` freshly and inspects real output.
   - Verifies functional behavior and edge cases against `docs/spec.md` (including UI/browser behavior for UI milestones where applicable).
   - Audits the diff for **KISS / DRY / SOLID** adherence and **zero AI commit attribution** (`git log` check).
   - Reports a clear `PASS` or `FAIL` with concrete evidence. If `FAIL`, the implementer fixes the gaps and the Verifier re-checks until `PASS`.
3. **Documentation Update:** Append workflow lessons (implementer + verifier prompts and findings) to `docs/agent-playbook.md` and generate `docs/reviews/milestone-N-*.md` (summary, files changed, verifier evidence, and a short checklist for the owner).
4. **Human Final Review Gate:** Execution **stops** and waits for the owner's review and explicit approval before starting the next milestone.
