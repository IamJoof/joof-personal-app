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
- *Pending milestone completion.*

### Milestone 2 — Persistence, Food Search & Reactive State
- *Pending milestone completion.*

### Milestone 3 — Core UI (Dashboard & Food Measurer)
- *Pending milestone completion.*

### Milestone 4 — Analytics, Profile Settings, PWA & Release Check
- *Pending milestone completion.*
