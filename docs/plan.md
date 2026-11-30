# Joof Personal App v2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Every milestone follows **Implementer Subagent (TDD) → Dedicated Checker/Verifier Subagent → Docs Update → Human Final Review Gate**. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild `joof-personal-app` from scratch on a clean `v2` branch as a KISS/DRY/SOLID, offline-first personal nutrition & health PWA with full engineering documentation and human-in-the-loop milestone review gates.

**Architecture:** Layered Clean Frontend with strict one-way dependencies (`components → state → domain / repositories / services`). Pure TypeScript domain functions own all metabolic, macro, and local-date math; persistence sits behind a `HealthRepository` interface (`LocalStorageHealthRepository` in production, `InMemoryHealthRepository` in tests); a single reactive `HealthContext` + `useDailySummary` replaces v1's `refreshKey` remount hack.

**Tech Stack:** React 19, TypeScript (strict), Vite 6, Tailwind CSS, Lucide React, Recharts, Vitest, React Testing Library, jsdom, Render Static Site.

**Spec:** `docs/superpowers/specs/2026-11-30-joof-personal-app-v2-design.md` (committed to `docs/spec.md` on `v2` in Task 1).

## Global Constraints

- **Git & Attribution (Strict):** Tag current `main` as `v1.0.0`, build on a clean orphan `v2` branch. **Zero AI attribution** anywhere in git commits, trailers, or worktree (no `Co-authored-by` AI trailers, no AI footers — user's git identity only).
- **Engineering Principles:** Strictly KISS, DRY, SOLID. No external state library (React Context + hooks only). No backend or authentication.
- **Strict Bonus Deficit Invariant:** Active exercise calories are tracked separately and **never** added back to eating allowance (`remaining = max(0, target - consumed)`).
- **Local-Timezone Dates:** All date keys (`YYYY-MM-DD`) use local calendar year/month/day — never `Date.prototype.toISOString().split('T')[0]`.
- **Food Search SLA:** External providers (USDA FoodData Central + Open Food Facts) enforce a `2.5s` timeout, accept an `AbortSignal`, and fall back to custom foods + 25 local seed staples.
- **Documentation:** Maintain `docs/spec.md`, `docs/plan.md`, `docs/adr/`, `docs/reviews/`, and `docs/agent-playbook.md` on `v2`.
- **Review Gates:** Every milestone passes a dedicated **Checker / Verifier Subagent** before pausing at the **Human Final Review Gate**.

## Review Focus

1. **Midnight / Non-UTC Timezone Rollover:** A user in UTC+8 logging food at 00:30 local time must write to today's local `YYYY-MM-DD` key, not yesterday's UTC key (pinned in Task 2).
2. **Corrupted or Full `localStorage`:** Malformed JSON in a stored key must recover safely to defaults without crashing; `QuotaExceededError` must surface a non-blocking warning banner instead of throwing uncaught (pinned in Task 4 & Task 6).
3. **Stale Out-of-Order Food Search Responses:** Typing quickly ("chi" → "chicken") must abort the earlier slow request so stale results never overwrite newer results (pinned in Task 5 & Task 8).
4. **Logging While Viewing a Past Date:** Adding food, water, weight, or exercise while viewing yesterday must mutate yesterday's log and leave today's log untouched (pinned in Task 6 & Task 7).
5. **Invalid Numeric Inputs (`0`, negative, `NaN`, empty string):** Portion grams, water, weight, height, age, and custom macros must be rejected or clamped safely at domain and UI boundaries without producing `NaN` totals (pinned in Task 3, Task 8 & Task 9).

---

## Milestone 1: Clean v2 Foundation & Domain Engine

### Task 1: Tag `v1.0.0`, Bootstrap Clean `v2` Branch, Docs & Tooling

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `tailwind.config.js`, `postcss.config.js`, `index.html`, `.gitignore`
- Create: `src/main.tsx`, `src/App.tsx`, `src/index.css`, `src/test/setup.ts`, `src/App.test.tsx`
- Create: `docs/spec.md`, `docs/plan.md`, `docs/agent-playbook.md`
- Create: `docs/adr/001-layered-clean-frontend.md`, `docs/adr/002-repository-interface-localstorage.md`, `docs/adr/003-strict-bonus-deficit-and-local-dates.md`, `docs/adr/004-food-search-fallback-and-abort.md`

**Interfaces:**
- Consumes: `docs/superpowers/specs/2026-11-30-joof-personal-app-v2-design.md`, `docs/superpowers/plans/2026-11-30-joof-personal-app-v2.md`
- Produces: Clean `v2` git branch with working Vite + React 19 + TS strict + Tailwind + Vitest toolchain and committed `docs/` baseline.

- [ ] **Step 1: Tag `v1.0.0` on `main` and create clean orphan `v2` branch**
  Run:
  ```bash
  git tag v1.0.0
  git checkout --orphan v2
  git rm -rf .
  ```
  Verify `git tag` includes `v1.0.0` and `git branch --show-current` outputs `v2`.

- [ ] **Step 2: Scaffold project config & install dependencies**
  Create `package.json` (React 19, TypeScript ~5.7, Vite 6, Tailwind CSS 3.4, Lucide React, Recharts, Vitest 3, `@testing-library/react`, `@testing-library/jest-dom`, `jsdom`), `tsconfig.json` (`strict: true`), `vite.config.ts` (Vitest `jsdom` + `src/test/setup.ts`), `tailwind.config.js`, `postcss.config.js`, `.gitignore`, `index.html`, `src/index.css`, `src/main.tsx`, and minimal `src/App.tsx` rendering `"Joof Personal App"`.
  Run: `npm install`

- [ ] **Step 3: Copy spec/plan into `docs/` and write initial ADRs + `docs/agent-playbook.md`**
  - Copy the approved spec to `docs/spec.md` and this plan to `docs/plan.md`.
  - Write concise 1-page ADRs `001` through `004` (Context, Decision, Consequences).
  - Initialize `docs/agent-playbook.md` with the Implementer → Checker → Human Reviewer protocol.

- [ ] **Step 4: Write smoke test in `src/App.test.tsx` and verify toolchain**
  ```tsx
  it('renders the application heading', () => {
    render(<App />);
    expect(screen.getByText(/joof personal app/i)).toBeInTheDocument();
  });
  ```
  Run: `npm test` and `npm run build`
  Expected: PASS (1 test) and clean production build in `dist/`.

- [ ] **Step 5: Commit (user identity only, zero AI attribution)**
  ```bash
  git add .
  git commit -m "chore: bootstrap clean v2 scaffold and engineering docs"
  ```

---

### Task 2: Core Types & Local-Timezone Date Utilities

**Files:**
- Create: `src/types/health.ts`, `src/types/food.ts`, `src/domain/date.ts`
- Test: `src/domain/date.test.ts`

**Interfaces:**
- Consumes: None
- Produces:
  - `src/types/health.ts`: `Sex` (`'male' | 'female'`), `ActivityLevel` (`'sedentary' | 'light' | 'moderate' | 'active' | 'very_active'`), `GoalType` (`'lose' | 'maintain' | 'gain'`), `MealType` (`'breakfast' | 'lunch' | 'dinner' | 'snacks'`), `UserProfile`, `DailyLog`, `CalorieBudget`, `BmiResult`, `DailySummary`
  - `src/types/food.ts`: `NutritionTotals`, `FoodItem`, `LoggedFoodItem`, `FoodSearchResult`
  - `src/domain/date.ts`:
    - `formatLocalDateKey(date: Date): string`
    - `getTodayDateKey(): string`
    - `parseLocalDateKey(dateKey: string): Date`
    - `shiftDateKey(dateKey: string, deltaDays: number): string`
    - `getRecentDateKeys(endDateKey: string, days: number): string[]`

- [ ] **Step 1: Write failing tests in `src/domain/date.test.ts`**
  Pin:
  - `formatLocalDateKey(new Date(2026, 0, 5, 0, 30))` returns `'2026-01-05'` (local calendar date, never shifted by UTC).
  - `shiftDateKey('2026-01-01', -1)` returns `'2025-12-31'`; `shiftDateKey('2024-02-28', 1)` returns `'2024-02-29'`.
  - `getRecentDateKeys('2026-01-03', 7)` returns 7 ascending keys from `'2025-12-28'` through `'2026-01-03'`.
  - `getRecentDateKeys('2026-01-03', 0)` returns `[]`.

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run src/domain/date.test.ts`
  Expected: FAIL (module not found).

- [ ] **Step 3: Create `src/types/health.ts`, `src/types/food.ts`, and implement `src/domain/date.ts`**
  Use local `getFullYear()`, `getMonth() + 1`, `getDate()` zero-padded to 2 digits; never call `toISOString()`.

- [ ] **Step 4: Run tests to verify pass**
  Run: `npx vitest run src/domain/date.test.ts`
  Expected: PASS.

- [ ] **Step 5: Commit (zero AI attribution)**
  ```bash
  git add src/types src/domain/date.ts src/domain/date.test.ts
  git commit -m "feat: add core health/food types and local-timezone date utilities"
  ```

---

### Task 3: Metabolic Calculator & Nutrition Domain

**Files:**
- Create: `src/domain/calculator.ts`, `src/domain/nutrition.ts`
- Test: `src/domain/calculator.test.ts`, `src/domain/nutrition.test.ts`

**Interfaces:**
- Consumes: `src/types/health.ts`, `src/types/food.ts`
- Produces:
  - `src/domain/calculator.ts`:
    - `calculateBMR(weightKg: number, heightCm: number, age: number, sex: Sex): number`
    - `calculateTDEE(bmr: number, activityLevel: ActivityLevel): number`
    - `calculateBMI(weightKg: number, heightCm: number): BmiResult` (`{ value, category, healthyMinKg, healthyMaxKg }`)
    - `calculateCalorieBudget(tdee: number, goalType: GoalType, customTargetCalories?: number): CalorieBudget` (`{ targetCalories, deficitOrSurplus }`)
    - `calculateRemainingCalories(targetCalories: number, consumedCalories: number): number`
  - `src/domain/nutrition.ts`:
    - `clampNonNegative(value: number, max?: number): number`
    - `scaleNutritionByGrams(per100g: NutritionTotals, grams: number): NutritionTotals`
    - `sumMealNutrition(items: LoggedFoodItem[]): NutritionTotals`
    - `sumDailyNutrition(meals: DailyLog['meals']): NutritionTotals`

- [ ] **Step 1: Write failing tests in `src/domain/calculator.test.ts` and `src/domain/nutrition.test.ts`**
  Pin:
  - Mifflin-St Jeor BMR: male `(75kg, 175cm, 30y)` = `1699`; female `(60kg, 165cm, 28y)` = `1330`.
  - TDEE multipliers: `sedentary: 1.2`, `light: 1.375`, `moderate: 1.55`, `active: 1.725`, `very_active: 1.9`.
  - WHO BMI categories (`underweight < 18.5`, `normal < 25`, `overweight < 30`, `obese >= 30`) and healthy weight range (`18.5`–`24.9` × height²).
  - Goal budget: `lose` = `tdee - 500` (floored at `1200`), `maintain` = `tdee`, `gain` = `tdee + 300`; valid `customTargetCalories > 0` overrides computed target.
  - Strict bonus deficit: `calculateRemainingCalories(1800, 1200)` = `600`; `calculateRemainingCalories(1800, 2100)` = `0` (signature takes no exercise argument so exercise can never be added back).
  - Invalid inputs (`0`, negative, `NaN`) return safe `0` / clamped values and never produce `NaN`.
  - `scaleNutritionByGrams` scales `per100g` accurately for `50g`, `100g`, `150g`, `200g`, and returns all zeros for `<= 0` or `NaN`.

- [ ] **Step 2: Run tests to verify failure**
  Run: `npx vitest run src/domain/calculator.test.ts src/domain/nutrition.test.ts`
  Expected: FAIL.

- [ ] **Step 3: Implement `src/domain/calculator.ts` and `src/domain/nutrition.ts`**
  Pure functions only; round calories to nearest integer and macros to 1 decimal place.

- [ ] **Step 4: Run all tests to verify pass**
  Run: `npm test`
  Expected: PASS.

- [ ] **Step 5: Commit (zero AI attribution)**
  ```bash
  git add src/domain/calculator.ts src/domain/calculator.test.ts src/domain/nutrition.ts src/domain/nutrition.test.ts
  git commit -m "feat: add metabolic calculator and nutrition domain engines"
  ```

---

### Milestone 1 Gate (Checker Subagent → Docs → Human Final Review)
- [ ] **Dedicated Checker / Verifier Subagent:** Independently run `npm test`, `npm run build`, inspect `git log --format=fuller` (confirm zero AI attribution), verify all domain invariants and KISS/DRY/SOLID compliance. Loop back if `FAIL`.
- [ ] **Docs Update:** Log Milestone 1 learnings in `docs/agent-playbook.md` and write `docs/reviews/milestone-1-foundation.md`.
- [ ] **Human Final Review Gate:** STOP and present Milestone 1 review brief + diff for owner sign-off.

---

## Milestone 2: Persistence, Food Search & Reactive State

### Task 4: `HealthRepository` Interface & `LocalStorageHealthRepository`

**Files:**
- Create: `src/repositories/healthRepository.ts`, `src/repositories/localStorageHealthRepository.ts`, `src/repositories/inMemoryHealthRepository.ts`
- Test: `src/repositories/localStorageHealthRepository.test.ts`

**Interfaces:**
- Consumes: `src/types/health.ts`, `src/types/food.ts`, `src/domain/date.ts`
- Produces:
  - `HealthRepository` interface:
    - `getProfile(): UserProfile`
    - `saveProfile(profile: UserProfile): { ok: true } | { ok: false; error: 'quota_exceeded' | 'storage_error' }`
    - `getDailyLog(dateKey: string): DailyLog`
    - `saveDailyLog(dateKey: string, log: DailyLog): { ok: true } | { ok: false; error: 'quota_exceeded' | 'storage_error' }`
    - `getRecentLogs(endDateKey: string, days: number): DailyLog[]`
    - `getCustomFoods(): FoodItem[]`
    - `saveCustomFood(food: FoodItem): { ok: true } | { ok: false; error: 'quota_exceeded' | 'storage_error' }`
  - `DEFAULT_USER_PROFILE: UserProfile`, `createEmptyDailyLog(dateKey: string): DailyLog`
  - `LocalStorageHealthRepository`, `InMemoryHealthRepository`

- [ ] **Step 1: Write failing tests in `src/repositories/localStorageHealthRepository.test.ts`**
  Pin:
  - Empty storage returns `DEFAULT_USER_PROFILE` and empty `DailyLog` for any `dateKey`.
  - Round-trip save/load for profile, daily logs, and custom foods under versioned keys (`joof_v2_*`).
  - Corrupted JSON string in `localStorage` recovers safely to default without throwing.
  - Partial/missing fields in stored profile merge safely with `DEFAULT_USER_PROFILE`.
  - Mocked `QuotaExceededError` on `setItem` returns `{ ok: false, error: 'quota_exceeded' }` instead of throwing.
  - `getRecentLogs(endDateKey, 7)` returns 7 logs in chronological order using `getRecentDateKeys`.

- [ ] **Step 2: Run test to verify failure**
  Run: `npx vitest run src/repositories/localStorageHealthRepository.test.ts`
  Expected: FAIL.

- [ ] **Step 3: Implement `healthRepository.ts`, `localStorageHealthRepository.ts`, and `inMemoryHealthRepository.ts`**

- [ ] **Step 4: Run tests to verify pass**
  Run: `npx vitest run src/repositories/localStorageHealthRepository.test.ts`
  Expected: PASS.

- [ ] **Step 5: Commit (zero AI attribution)**
  ```bash
  git add src/repositories
  git commit -m "feat: add HealthRepository interface and resilient localStorage adapter"
  ```

---

### Task 5: Food Search Providers, Seed Library & Fallback Service

**Files:**
- Create: `src/services/foodSearchProvider.ts`, `src/services/seedFoods.ts`, `src/services/usdaProvider.ts`, `src/services/openFoodFactsProvider.ts`, `src/services/foodSearchService.ts`
- Test: `src/services/foodSearchService.test.ts`

**Interfaces:**
- Consumes: `src/types/food.ts`
- Produces:
  - `FoodSearchProvider`: `{ readonly name: string; search(query: string, signal?: AbortSignal): Promise<FoodItem[]> }`
  - `SEED_FOODS: FoodItem[]` (25 staple foods with per-100g macros)
  - `usdaProvider: FoodSearchProvider`, `openFoodFactsProvider: FoodSearchProvider`
  - `createFoodSearchService(options?: { providers?: FoodSearchProvider[]; timeoutMs?: number }): { search(query: string, customFoods: FoodItem[], signal?: AbortSignal): Promise<FoodSearchResult> }`

- [ ] **Step 1: Write failing tests in `src/services/foodSearchService.test.ts`**
  Pin:
  - Blank/whitespace query skips external providers and returns custom foods + `SEED_FOODS` with `isOfflineFallback: false`.
  - Both external providers succeed → merges custom + external + local matches, deduplicating case-insensitively by trimmed name.
  - One provider rejects/times out (`> 2500ms`), other succeeds → returns surviving external + local results without throwing.
  - Both providers fail or exceed `2500ms` timeout → returns local matches with `isOfflineFallback: true`.
  - Caller `AbortSignal` aborts in-flight search → propagates abort / does not resolve stale data.

- [ ] **Step 2: Run test to verify failure**
  Run: `npx vitest run src/services/foodSearchService.test.ts`
  Expected: FAIL.

- [ ] **Step 3: Implement `foodSearchProvider.ts`, `seedFoods.ts` (25 staples), `usdaProvider.ts`, `openFoodFactsProvider.ts`, and `foodSearchService.ts`**
  Combine caller `signal` with a `2500ms` timeout `AbortController` per provider call.

- [ ] **Step 4: Run tests to verify pass**
  Run: `npx vitest run src/services/foodSearchService.test.ts`
  Expected: PASS.

- [ ] **Step 5: Commit (zero AI attribution)**
  ```bash
  git add src/services
  git commit -m "feat: add dual food search service with timeout, abort, and offline fallback"
  ```

---

### Task 6: Reactive State (`HealthContext` & `useDailySummary`)

**Files:**
- Create: `src/state/HealthContext.tsx`, `src/state/useDailySummary.ts`
- Test: `src/state/HealthContext.test.tsx`

**Interfaces:**
- Consumes: `src/types/*`, `src/domain/*`, `src/repositories/healthRepository.ts`
- Produces:
  - `HealthProvider({ repository, initialDateKey?, children })`
  - `useHealth()`: `{ profile, selectedDate, dailyLog, recentLogs, customFoods, storageWarning, clearStorageWarning, setSelectedDate, addMealItem, removeMealItem, addWater, setWater, setWeight, setExerciseCalories, updateProfile, addCustomFood }`
  - `useDailySummary()`: `DailySummary` (`{ bmr, tdee, bmi, budget, consumed, remainingCalories, bonusDeficitCalories, waterProgressPct }`)

- [ ] **Step 1: Write failing tests in `src/state/HealthContext.test.tsx`**
  Pin using `InMemoryHealthRepository`:
  - `addMealItem` immediately updates `dailyLog`, `consumed.calories`, and `remainingCalories` without remounting.
  - `setExerciseCalories(400)` updates `bonusDeficitCalories` to `400` and leaves `remainingCalories` strictly unchanged.
  - Switching `selectedDate` to yesterday and calling `addMealItem` / `addWater(250)` mutates yesterday's log and leaves today's log untouched.
  - When repository returns `{ ok: false, error: 'quota_exceeded' }`, `storageWarning` becomes non-null.

- [ ] **Step 2: Run test to verify failure**
  Run: `npx vitest run src/state/HealthContext.test.tsx`
  Expected: FAIL.

- [ ] **Step 3: Implement `src/state/HealthContext.tsx` and `src/state/useDailySummary.ts`**

- [ ] **Step 4: Run all tests to verify pass**
  Run: `npm test`
  Expected: PASS.

- [ ] **Step 5: Commit (zero AI attribution)**
  ```bash
  git add src/state
  git commit -m "feat: add reactive HealthContext and single-source useDailySummary hook"
  ```

---

### Milestone 2 Gate (Checker Subagent → Docs → Human Final Review)
- [ ] **Dedicated Checker / Verifier Subagent:** Independently run `npm test`, `npm run build`, audit `git log` (zero AI attribution), verify repository resilience, search abort/timeout behavior, and reactive state invariants. Loop back if `FAIL`.
- [ ] **Docs Update:** Log Milestone 2 learnings in `docs/agent-playbook.md` and write `docs/reviews/milestone-2-data-and-search.md`.
- [ ] **Human Final Review Gate:** STOP and present Milestone 2 review brief + diff for owner sign-off.

---

## Milestone 3: Core UI (Dashboard & Food Measurer)

### Task 7: Layout Shell, Navigation & Daily Dashboard

**Files:**
- Create: `src/components/layout/AppShell.tsx`, `src/components/layout/BottomNav.tsx`
- Create: `src/components/dashboard/Dashboard.tsx`, `src/components/dashboard/MetricTile.tsx`, `src/components/dashboard/MealSection.tsx`, `src/components/dashboard/QuickLogModal.tsx`
- Test: `src/components/dashboard/Dashboard.test.tsx`

**Interfaces:**
- Consumes: `src/state/HealthContext.tsx`, `src/state/useDailySummary.ts`, `src/domain/date.ts`
- Produces:
  - `NavTab = 'dashboard' | 'analytics' | 'profile'`
  - `AppShell`, `BottomNav`, `Dashboard({ onOpenMeasurer: (meal: MealType) => void })`

- [ ] **Step 1: Write failing tests in `src/components/dashboard/Dashboard.test.tsx`**
  Pin with `HealthProvider` + `InMemoryHealthRepository`:
  - Renders 2x2 pastel metric tiles (Calories, Water, Scale Weight, Burned Exercise) and 4 meal sections (`Breakfast`, `Lunch`, `Dinner`, `Snacks`).
  - Clicking `+250ml` on Water tile increments water by `250ml`.
  - Logging `300 kcal` exercise via `QuickLogModal` updates Burned Exercise tile while `Remaining` calories stay unchanged.
  - Clicking previous-day arrow switches date and shows that date's separate log; removing a logged meal item updates totals immediately.

- [ ] **Step 2: Run test to verify failure**
  Run: `npx vitest run src/components/dashboard/Dashboard.test.tsx`
  Expected: FAIL.

- [ ] **Step 3: Implement layout and dashboard components**
  Keep each component small and focused; show non-blocking `storageWarning` banner in `AppShell` when present.

- [ ] **Step 4: Run tests to verify pass**
  Run: `npx vitest run src/components/dashboard/Dashboard.test.tsx`
  Expected: PASS.

- [ ] **Step 5: Commit (zero AI attribution)**
  ```bash
  git add src/components/layout src/components/dashboard
  git commit -m "feat: add AppShell, BottomNav, and pastel Daily Dashboard"
  ```

---

### Task 8: Precision Food Measurer Modal

**Files:**
- Create: `src/components/measurer/FoodMeasurerModal.tsx`, `src/components/measurer/FoodSearchList.tsx`, `src/components/measurer/PortionControl.tsx`
- Test: `src/components/measurer/FoodMeasurerModal.test.tsx`

**Interfaces:**
- Consumes: `src/state/HealthContext.tsx`, `src/state/useDailySummary.ts`, `src/services/foodSearchService.ts`, `src/domain/nutrition.ts`
- Produces:
  - `FoodMeasurerModal({ isOpen: boolean, initialMeal: MealType, onClose: () => void, searchService? })`

- [ ] **Step 1: Write failing tests in `src/components/measurer/FoodMeasurerModal.test.tsx`**
  Pin:
  - Selecting a food and clicking `150g` preset updates live calories/protein/carbs/fats and remaining budget preview.
  - Entering `0`, negative, or non-numeric grams disables submit and never logs `NaN`.
  - Typing a query triggers debounced search and aborts prior in-flight `AbortSignal` when query changes.
  - When search returns `isOfflineFallback: true`, displays subtle offline fallback badge and still allows logging local foods.
  - Creating a custom food saves it to repository and makes it immediately selectable; submitting logs into the currently `selectedDate` and chosen meal.

- [ ] **Step 2: Run test to verify failure**
  Run: `npx vitest run src/components/measurer/FoodMeasurerModal.test.tsx`
  Expected: FAIL.

- [ ] **Step 3: Implement `FoodMeasurerModal`, `FoodSearchList`, and `PortionControl`**

- [ ] **Step 4: Run all tests to verify pass**
  Run: `npm test`
  Expected: PASS.

- [ ] **Step 5: Commit (zero AI attribution)**
  ```bash
  git add src/components/measurer
  git commit -m "feat: add precision FoodMeasurerModal with cancellable search and custom foods"
  ```

---

### Milestone 3 Gate (Checker Subagent → Docs → Human Final Review)
- [ ] **Dedicated Checker / Verifier Subagent:** Independently run `npm test`, `npm run build`, audit `git log` (zero AI attribution), verify Dashboard + Food Measurer interactive flows and KISS/DRY/SOLID component boundaries. Loop back if `FAIL`.
- [ ] **Docs Update:** Log Milestone 3 learnings in `docs/agent-playbook.md` and write `docs/reviews/milestone-3-core-ui.md`.
- [ ] **Human Final Review Gate:** STOP and present Milestone 3 review brief + diff for owner sign-off.

---

## Milestone 4: Analytics, Profile Settings, PWA & Release Check

### Task 9: 7-Day Analytics, Profile Settings & Full App Wiring

**Files:**
- Create: `src/components/analytics/AnalyticsView.tsx`, `src/components/analytics/IntakeChart.tsx`, `src/components/analytics/MacroRings.tsx`
- Create: `src/components/profile/ProfileSettings.tsx`
- Modify: `src/App.tsx`
- Test: `src/components/analytics/AnalyticsView.test.tsx`, `src/components/profile/ProfileSettings.test.tsx`, `src/App.test.tsx`

**Interfaces:**
- Consumes: `src/state/HealthContext.tsx`, `src/state/useDailySummary.ts`, `src/components/layout/*`, `src/components/dashboard/*`, `src/components/measurer/*`, `src/repositories/localStorageHealthRepository.ts`
- Produces: Complete wired `App` with tab navigation (`Dashboard`, `Analytics`, `Profile`) and `FoodMeasurerModal`.

- [ ] **Step 1: Write failing tests in `AnalyticsView.test.tsx`, `ProfileSettings.test.tsx`, and `App.test.tsx`**
  Pin:
  - `AnalyticsView` renders 7-day calorie summary, macro completion breakdown, and WHO BMI category + healthy weight bracket.
  - `ProfileSettings` validates biometric inputs (rejects `<= 0` age/height/weight) and saving a new goal or custom target immediately updates the budget across views.
  - `App.test.tsx` end-to-end flow: open measurer → select food → log `100g` to Lunch → switch to Analytics and back to Dashboard → totals stay in sync without remount hacks.

- [ ] **Step 2: Run tests to verify failure**
  Run: `npx vitest run src/components/analytics/AnalyticsView.test.tsx src/components/profile/ProfileSettings.test.tsx src/App.test.tsx`
  Expected: FAIL.

- [ ] **Step 3: Implement `AnalyticsView`, `IntakeChart`, `MacroRings`, `ProfileSettings`, and wire `src/App.tsx`**

- [ ] **Step 4: Run all tests to verify pass**
  Run: `npm test`
  Expected: PASS.

- [ ] **Step 5: Commit (zero AI attribution)**
  ```bash
  git add src/components/analytics src/components/profile src/App.tsx src/App.test.tsx
  git commit -m "feat: add 7-day AnalyticsView, ProfileSettings, and full App wiring"
  ```

---

### Task 10: PWA Assets, Render Config & Final v2 README

**Files:**
- Create: `public/manifest.webmanifest`, `public/icon.svg`, `render.yaml`, `README.md`
- Modify: `index.html`

**Interfaces:**
- Consumes: Completed `src/` and `docs/`
- Produces: Deploy-ready PWA static site bundle and complete project README linking to `docs/`.

- [ ] **Step 1: Add PWA manifest, icon, `index.html` manifest/theme tags, `render.yaml`, and v2 `README.md`**
  - `render.yaml`: static site, `npm install --include=dev && npm run build`, `staticPublishPath: ./dist`, SPA rewrite `/* -> /index.html`.
  - `README.md`: v2 overview, architecture link (`docs/spec.md`, `docs/adr/`, `docs/agent-playbook.md`), local scripts, and Render deployment steps.

- [ ] **Step 2: Run full test suite and production build**
  Run: `npm test` and `npm run build`
  Expected: All tests PASS, zero TypeScript errors, clean `dist/` bundle.

- [ ] **Step 3: Verify git history has zero AI attribution**
  Run: `git log --format="%H %an <%ae> %s%n%b"`
  Expected: Only user's identity, zero AI trailers or attribution.

- [ ] **Step 4: Commit (zero AI attribution)**
  ```bash
  git add public index.html render.yaml README.md
  git commit -m "chore: add PWA manifest, Render blueprint, and v2 README"
  ```

---

### Milestone 4 Gate (Final Checker Subagent → Docs → Human Final Release Review)
- [ ] **Dedicated Checker / Verifier Subagent:** Full-branch verification (`npm test`, `npm run build`, spec coverage check, KISS/DRY/SOLID audit, `git log` zero-AI-attribution check, live dev server smoke check). Loop back if `FAIL`.
- [ ] **Docs Update:** Finalize `docs/agent-playbook.md` and write `docs/reviews/milestone-4-analytics-and-pwa.md`.
- [ ] **Human Final Review Gate:** STOP and present the complete v2 release review for your final decision on whether to merge `v2` into `main`.
