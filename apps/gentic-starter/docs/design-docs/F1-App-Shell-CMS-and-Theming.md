# F1 — App shell, CMS, and theming

## A) Introduction and scope

This feature is the operator-style shell that every Gentic Starter page runs in. It copies Dashboard conventions: MUI App Router layout, shared `DashboardLayout`, CMS-driven navigation, and theme spacing (`dense` | `compact` | `comfortable`).

### Scope

In scope:

- root layout with `@repo/themes` `AppTheme` and MUI cache provider;
- `StarterShell` wrapping `@repo/ui/layouts` `DashboardLayout`;
- CMS module `src/cms/starter.ts` for nav, copy, and DOM ids;
- Overview and Settings pages assembled from `@repo/ui/dashboard` primitives.

Out of scope:

- production authentication;
- custom layout components that duplicate `packages/ui`.

## B) Dependencies

| Dependency | Type | Purpose in this design |
|------------|------|------------------------|
| Architecture spec | Internal | Layering and UI contract |
| `@repo/ui` | Package | `DashboardLayout`, `PageHeader`, `OnboardingStepCard`, `StatCard` |
| `@repo/themes` | Package | `AppTheme`, dashboard theme, sizing |
| Dashboard CMS pattern | Internal reference | `apps/dashboard/src/cms/gentic-dashboard.ts` |

## C) Core design

### C1. CMS is the source of visible content

#### Design choice
Navigation labels, page titles, empty states, and e2e ids live in `src/cms/starter.ts`. Pages import CMS; they do not hardcode copy.

#### Rationale
Askable and Dashboard keep product strings configurable. Cloud Agents must extend CMS instead of scattering English through JSX.

### C2. Thin app, shared UI

#### Design choice
The starter composes `@repo/ui` instead of forking Dashboard’s `ai-agent/layout.tsx`.

#### Rationale
Keeps `apps/gentic-starter` extractable while still training agents on the real shared component library.

### C3. Demo profile, not auth

#### Design choice
`DashboardLayout` receives a CMS demo `userProfile`. Auth is a future major feature.

#### Rationale
Cloud Agents can run e2e without secrets. Shipping fake auth would invite storing credentials.

## D) Design specifications

### D1. Data

No persistent records. Demo tenant id is `gentic-starter`.

### D2. APIs

None for the shell. Overview reads `GET /api/health` (see F3).

### D3. UI

| Route | Assembly | CMS |
|-------|----------|-----|
| `/` | `StarterOverview` | `starterOverviewPage` |
| `/settings` | `StarterSettingsPage` | `starterSettingsPage` |

Shell sets `debug` so theme/sizing controls remain visible while this is a template.

### D4. Tests

| Layer | Cases | Location |
|-------|-------|----------|
| Unit | CMS nav and ids | `src/__tests__/unit/cms/starter-content.test.ts` |
| E2E | `ST-E2E-001` overview heading and health card | `e2e/overview.spec.ts` |

## E) Rollout and progress

Ships in v0.1.0 as the baseline shell. **Superseded for UI/theming packages by [F4](./F4-Local-Theming-and-Shell-UI.md)** — the starter now vendors layout and four theme styles locally.
