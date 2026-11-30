# Joof Personal App (v2)

An offline-first personal nutrition and health tracking Progressive Web App (PWA) built with React, TypeScript, Vite, and Tailwind CSS.

> **Version note:** The original v1 implementation is preserved at git tag [`v1.0.0`](../../releases/tag/v1.0.0).

## Key Features

- **Precision Gram Measurer**: Scale any food item by exact gram weight with real-time calorie and macro calculation (protein, carbs, fat).
- **Dual External Food Search + Offline Fallback**: Queries external nutrition APIs with automatic fallback to a curated 25-staple local food database when offline or rate-limited.
- **Mifflin-St Jeor Health Engine**: Computes BMR, activity-adjusted TDEE, and BMI from user profile metrics.
- **Strict Bonus Deficit Engine**: Enforces a disciplined daily calorie budget and tracks strict vs. bonus deficit progress.
- **Pastel Daily Dashboard**: Calm, high-contrast daily summary of calories, macros, meal logs, and water/goal progress.
- **7-Day Analytics**: Visual trend charts for weekly calorie intake, deficit adherence, and macro distribution.
- **Offline-First PWA**: Local persistence via browser storage, installable web app manifest, and zero backend dependency.

## Architecture

Layered Clean Frontend with unidirectional dependencies:

```text
types -> domain -> repositories -> services -> state -> components
```

- `src/types/` — Shared TypeScript domain and UI contracts
- `src/domain/` — Pure nutrition, BMR/TDEE/BMI, and deficit calculation logic
- `src/repositories/` — Local storage persistence adapters
- `src/services/` — External food search clients and offline fallback orchestration
- `src/state/` — Application state management and hooks
- `src/components/` — Presentational and interactive React UI components

## Documentation

- [Product & Technical Specification](docs/spec.md)
- [Implementation Plan](docs/plan.md)
- [Architecture Decision Records (ADRs)](docs/adr/)
- [Agent Playbook](docs/agent-playbook.md)
- [Code Reviews](docs/reviews/)

## Tech Stack & Local Scripts

- **Framework**: React 19 + TypeScript 5 + Vite 6
- **Styling & Icons**: Tailwind CSS 3 + Lucide React
- **Charts**: Recharts
- **Testing**: Vitest + Testing Library (`jsdom`)

```bash
npm install        # Install dependencies
npm run dev        # Start local Vite dev server
npm test           # Run unit and component tests (Vitest)
npm run build      # Type-check and build production bundle into dist/
npm run preview    # Preview the production build locally
```

## Deployment (Render)

### Option 1: Render Blueprint (Recommended)

This repository includes a [`render.yaml`](render.yaml) blueprint configured for Render Static Sites.

1. Push the repository to GitHub/GitLab.
2. In the Render dashboard, select **New + -> Blueprint** and connect this repository.
3. Render automatically creates the `joof-personal-app` static site with SPA fallback routing (`/* -> /index.html`).

### Option 2: Manual Static Site Setup

1. In the Render dashboard, select **New + -> Static Site**.
2. Set **Build Command** to `npm install --include=dev && npm run build`.
3. Set **Publish Directory** to `dist`.
4. Add a **Rewrite** rule: Source `/*` -> Destination `/index.html`.
