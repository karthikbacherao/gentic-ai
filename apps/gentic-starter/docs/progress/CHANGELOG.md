# Changelog

## 0.2.0 — 2026-08-19

- Database service with memory and Prisma backends; Postgres schema `gentic_starter` isolates this app from other products (F5).
- Tenant-scoped login, signup, session cookie, and `/login` outside the dashboard shell.
- Tenant ids are validated for reserved schemas and other-app conflicts.
- Items persist through the database service. Health reports `dbMode`.

## 0.1.0 — 2026-08-19

- Initial Gentic Starter template: App shell (F1), tenant-scoped items (F2), health endpoint (F3).
- Local four-style theming and vendored shell UI (F4): dashboard, modern, classic, grayscale.
- Vitest unit + integration tests and Playwright e2e.
- AGENTS.md, Cursor rules, and Cloud Agent environment config.
- Docs hub linked from the app README.
