# AI-Agent Build Workflow & Learning Playbook

This playbook documents the human-controlled AI-agent workflow used to build `joof-personal-app` v2 from scratch on the `v2` branch.

## Core Rules

1. **Human Owner = Final Reviewer:** No milestone advances without explicit human review and approval at the milestone gate.
2. **Zero AI Attribution in Git:** Commits use only the repository owner's configured git identity. No `Co-authored-by` AI trailers or AI-generated footers anywhere in commits or files.
3. **Engineering Principles:** Strictly apply **KISS, DRY, SOLID**, strict TypeScript, and **TDD (Red → Green → Refactor)**.

## Per-Milestone Execution Loop

```text
Implementer Subagent (TDD) -> Dedicated Verifier Subagent -> Playbook & Review Brief -> Human Final Review Gate
```

1. **Implementer Subagent (Scoped Task, TDD):**
   - Receives one concrete task from `docs/plan.md`.
   - Writes failing tests first (Red), runs them to observe failure, implements the minimal clean code (Green), refactors if needed, and commits atomically with plain conventional commit messages.
2. **Dedicated Checker / Verifier Subagent (Independent Role):**
   - Never trusts the implementer's summary at face value.
   - Freshly runs `npm test` and `npm run build` and inspects real output.
   - Checks functional correctness and edge cases against `docs/spec.md`.
   - Audits diffs for KISS / DRY / SOLID adherence and verifies `git log` contains zero AI attribution.
   - Outputs `PASS` or `FAIL` with evidence. Any `FAIL` loops back to the implementer before human review.
3. **Documentation & Review Brief:**
   - Append concise workflow learnings below.
   - Generate `docs/reviews/milestone-N-*.md` summarizing scope, files changed, verifier evidence, and a short checklist for the human reviewer.
4. **Human Final Review Gate:**
   - Work stops until the owner reviews the diff/brief and explicitly approves proceeding to the next milestone.

---

## Milestone Learnings Log

### Milestone 1 — Clean v2 Foundation & Domain Engine
- **What worked well:** Defining reusable `implementer` and `checker` subagent roles kept prompts concise and responsibilities crisp. Passing exact `Consumes`/`Produces` TypeScript signatures in each task prompt prevented drift between Task 2 (`types/` + `date.ts`) and Task 3 (`calculator.ts` + `nutrition.ts`).
- **TDD discipline:** All 3 tasks proved Red → Green before committing, finishing with 30 passing unit/smoke tests and zero TypeScript errors.
- **What the Dedicated Checker Subagent caught:**
  1. Spotted 16 unstaged EOF-newline diffs left in the working tree from initial Windows file creation — cleaned via `git checkout -- .` before human review.
  2. Flagged a minor return-type refinement for Milestone 2 (`docs/spec.md` & `ADR 002` show `void` on repository save methods while `docs/plan.md` refines them to a typed `SaveResult` union for `QuotaExceededError` handling) — noted ahead of Task 4.
- **Git hygiene:** Verified `v1.0.0` tagged on `main`, clean orphan `v2` branch, and zero AI attribution across all commits.

### Milestone 2 — Persistence, Food Search & Reactive State
- **What worked well:**
  - Designing `HealthRepository` with `InMemoryHealthRepository` (including `failWritesWith`) made `HealthContext` tests fast, deterministic, and completely decoupled from `localStorage`.
  - Carrying Milestone 1's minor Checker note (`SaveResult` doc sync) straight into Task 4 kept `docs/spec.md`, `ADR 002`, and `src/repositories/` 100% aligned.
- **TDD discipline:** 27 new tests added across repositories (9), food search service (11), and reactive state (7) — total 57/57 passing, proving timeout/abort handling, partial provider failure, corrupted storage recovery, quota warnings, and date-scoped mutations.
- **What the Dedicated Checker Subagent verified & noted:**
  - Verified zero direct `localStorage` calls outside `LocalStorageHealthRepository`, zero `refreshKey` hacks, clean timer/listener cleanup in `foodSearchService`, and zero AI attribution across all commits.
  - Noted two low-priority minor items (tiny 6-line `clampMacro` duplication across the 2 external providers; clamping negative `waterMl` if manually corrupted in storage) — both logged as non-blocking.

### Milestone 3 — Core UI (Dashboard & Food Measurer)
- **What worked well:**
  - Because `HealthProvider` accepts `InMemoryHealthRepository` and `FoodMeasurerModal` accepts an injected `searchService` + `debounceMs`, UI integration tests ran cleanly in jsdom without flaky real timers or network/localStorage mocks.
  - Splitting `FoodMeasurerModal` into 3 focused components (`FoodSearchList`, `PortionControl`, `FoodMeasurerModal`) kept every file small and easy to audit.
- **TDD discipline:** 12 new UI integration tests added (`Dashboard.test.tsx`: 7, `FoodMeasurerModal.test.tsx`: 5) — total 69/69 passing, covering `+250ml` water quick-add, strict bonus deficit on exercise logging, date-scoped mutations, `AbortController` stale-search cancellation, offline fallback badge, invalid gram rejection, and custom food creation.
- **What the Dedicated Checker Subagent verified & noted:**
  - Confirmed zero direct `localStorage` calls in `src/components/`, proper debounce + `AbortController` cleanup, clean `git status`, and zero AI attribution.
  - Logged 3 non-blocking minor observations (redundant `onSelectFood` call on custom food create, small UUID helper duplication, and direct `Math.max` vs `calculateRemainingCalories` one-liner).

### Milestone 4 — Analytics, Profile Settings, PWA & Release Check
- **What worked well:**
  - Injecting `repository`, `searchService`, and `debounceMs` into `App` via optional props (DIP) enabled a true end-to-end `App.test.tsx` covering Food Measurer → Dashboard → Analytics → Profile Settings → Dashboard recalculation with zero mocks of `localStorage` or timers.
  - Handling jsdom's missing `ResizeObserver` gracefully inside `IntakeChart` kept Recharts rendering cleanly in both tests and browsers.
- **Whole-Branch Checker Verification:**
  - Verified **72/72 tests passing** across 11 suites, clean TypeScript + Vite build, valid PWA manifest & icon in `dist/`, all 5 `Review Focus` edge-case classes pinned by tests, zero `refreshKey` hacks, zero `toISOString().split('T')[0]` bugs, and **zero AI attribution across all commits**.
### Security & API-Abuse Hardening Pass (Dedicated `security-auditor` Subagent)
- **Role added:** Created a dedicated read-only `security-auditor` subagent focused on outbound/inbound API abuse, rate-limit hygiene, untrusted data validation, browser/deployment headers, secrets, and `npm audit`.
- **Findings caught & resolved (5/5 `RESOLVED`, re-verified `PASS`):**
  1. Added CSP, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and `Permissions-Policy` in `render.yaml`.
  2. Added outbound API-abuse controls (`>= 2` char min query, `80` char cap, 5-min bounded FIFO cache, per-provider 5-min HTTP `429` cooldown, `350ms` debounce, and decoupled `customFoods` from external re-fetches).
  3. Hardened `localStorageHealthRepository.ts` with element-level shape guards, enum allowlists, and sign/range bounds.
  4. Added defensive `unknown` JSON parsing & `asTrimmedString` guards in `usdaProvider.ts` and `openFoodFactsProvider.ts`.
  5. Added upper numeric bounds and `maxLength` caps across UI forms (`QuickLogModal`, `ProfileSettings`, `FoodSearchList`, `FoodMeasurerModal`).
- **Verification:** `npm test` **85/85 passed** across 11 suites; `npm run build` clean; `npm audit --omit=dev` **0 production vulnerabilities**; zero AI commit attribution.

### Overall Key Takeaway for Future AI-Agent Projects
- Separating **Implementer Subagents (TDD)**, a **Dedicated Checker / Verifier Subagent**, and a **Dedicated Security & API-Abuse Auditor**, all gated by **Human Final Review**, keeps code clean, auditable, and strictly under your control.

