# Progress — Gentic Starter

| Version | Status | Date |
|---------|--------|------|
| 0.2.0 | Current | 2026-08-19 |
| 0.1.0 | Shipped | 2026-08-19 |

## v0.2.0

| Feature | Design doc | Status |
|---------|------------|--------|
| Database service + tenant-scoped login | [F5](../design-docs/F5-Database-and-Tenant-Login.md) | Done |

## v0.1.0

| Feature | Design doc | Status |
|---------|------------|--------|
| App shell, CMS, theming | [F1](../design-docs/F1-App-Shell-CMS-and-Theming.md) | Done |
| Tenant-scoped items | [F2](../design-docs/F2-Tenant-Scoped-Items.md) | Done |
| Health endpoint | [F3](../design-docs/F3-Health-and-Observability.md) | Done |
| Local theming and shell UI | [F4](../design-docs/F4-Local-Theming-and-Shell-UI.md) | Done |
| Test pyramid + Cloud Agent rules | [test guidelines](../testing/test-guidelines.md) | Done |

## Next (not started)

| Feature | Notes |
|---------|-------|
| OAuth / SSO | Major feature — new design doc required |
| Operator RBAC | Follow Dashboard tenant + role model |
| Deep health (Prisma ping) | Extend F3 when prisma mode is the default deploy path |

When a Cloud Agent ships work, append a row here and a bullet in [CHANGELOG.md](./CHANGELOG.md).
