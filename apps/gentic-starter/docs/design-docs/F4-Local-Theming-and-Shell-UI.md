# F4 — Local theming and shell UI

## A) Introduction and scope

Gentic Starter must extract as a **standalone** Cloud Agents repo. Depending on `@repo/ui` and `@repo/themes` blocked that. This feature vendors the operator shell and four Gentic theme styles into the app.

### Scope

In scope:

- four theme styles: `dashboard`, `modern`, `classic`, `grayscale`;
- spacing `dense` | `compact` | `comfortable`;
- light / dark / system color scheme;
- local UI: `DashboardLayout`, `SideMenu`, `PageHeader`, `OnboardingStepCard`, `StatCard`, `StatusChip`;
- persistence of style + sizing in `localStorage`;
- Settings + app-bar controls.

Out of scope:

- copying the full `packages/themes` / `packages/ui` trees;
- MUI X charts/data-grid theme augmentations;
- production branding admin APIs.

## B) Dependencies

| Dependency | Type | Purpose in this design |
|------------|------|------------------------|
| F1 App shell | Internal | CMS and layout slots |
| MUI 7 + Emotion | Package | Theme runtime |
| Askable/Dashboard theme families | Reference | Color and radius intent |

## C) Core design

### C1. Four first-class styles, not a dump of every Gentic theme

#### Design choice
Ship **dashboard**, **modern**, **classic**, and **grayscale** as `src/theme/styles/*`, built through one factory (`createStyleTheme`).

#### Rationale
Those four match the Gentic “theme style” families used across Dashboard (operator, gradient-modern, classic MUI, grayscale). Extra ids (`radix`, `shadcn`, `material`) stay out of the starter to keep the switcher teachable.

### C2. App-owned UI kit

#### Design choice
Shell primitives live in `src/components/ui/`. Pages import from `@/components/ui`, never `@repo/ui`.

#### Rationale
Extraction is copy `apps/gentic-starter` only. Cloud Agents extend local components instead of reaching into the monorepo.

### C3. Appearance is context, copy is CMS

#### Design choice
`AppThemeProvider` holds `themeId` and `sizing`. Labels and select ids live in `src/cms/starter.ts`.

#### Rationale
Same CMS rule as F1. Tests target `#starter-theme-select`.

## D) Design specifications

### D1. Data

No tenant records. Browser keys: `gentic-starter-theme-id`, `gentic-starter-sizing`.

### D2. APIs

None.

### D3. UI

| Location | Behavior |
|----------|----------|
| `src/theme/` | Registry + provider |
| App bar | Theme + spacing + color-mode |
| `/settings` | Same controls with stable ids + style descriptions |

DOM: `[data-gentic-theme]` and `[data-gentic-sizing]` on the provider wrapper.

### D4. Tests

| Layer | Cases | Location |
|-------|-------|----------|
| Unit | `ST-U-THEME-001`–`003` four ids, distinct palettes, sizing | `src/__tests__/unit/lib/theme-registry.test.ts` |
| E2E | `ST-E2E-004` switch all four styles | `e2e/theming.spec.ts` |

## E) Rollout and progress

Ships in v0.1.0 as a follow-on to F1. F1’s `@repo/ui` / `@repo/themes` dependency is superseded.
