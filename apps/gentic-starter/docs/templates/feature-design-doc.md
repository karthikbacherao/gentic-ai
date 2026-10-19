# Feature design doc template

Copy this file to `docs/design-docs/<Feature-Name>.md` **before** implementing a major feature. Link the new file from the root README design-docs table.

A major feature is any new user-facing page, API resource, data model, integration, or auth/security boundary.

## A) Introduction and scope

What problem this feature solves, who it is for, and what “done” means.

### Scope

In scope:

- …

Out of scope:

- …

## B) Dependencies

| Dependency | Type | Purpose in this design |
|------------|------|------------------------|
| Architecture spec | Internal | … |
| Existing feature docs | Internal | … |
| Local UI kit / `src/theme` | Internal | … |
| Database / auth / vendor | External | … |

## C) Core design

### C1. …

#### Design choice

…

#### Rationale

…

## D) Design specifications

### D1. Data

Records must include `tenantId` and `userId`. Document fields, validation, and isolation rules.

### D2. APIs

Method, path, headers (`x-tenant-id`, `x-user-id`), request/response, error codes.

### D3. UI

Pages, `src/components/ui` components reused, CMS keys, spacing/theming notes, loading/empty/error states.

### D4. Tests

| Layer | Cases | Location |
|-------|-------|----------|
| Unit | … | `src/__tests__/unit/...` |
| Integration | `ST-IT-…` | `src/__tests__/integration/...` |
| E2E | `ST-E2E-…` | `e2e/...` |

## E) Rollout and progress

- Version target (e.g. v0.2.0)
- Feature flag (if any)
- Progress log entry to add
- README links to add
