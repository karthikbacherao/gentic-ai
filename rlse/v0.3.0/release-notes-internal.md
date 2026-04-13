# Askable v0.3.0 — Internal release notes

**Version:** v0.3.0  
**Target environment:** Production (confirm with rlse-mgmt before applying migrations).  
**Release doc:** [rlse-doc.md](./rlse-doc.md)  
**Date (draft):** 2026-04-12  

---

## Summary

Third production release of Askable: performance, scalability, widget audio UX (VAD / noise reduction), optional Redis read caching, DB path optimizations and slow-query observability, perf regression framework and suites, **Askable Playground** (voice parameter experimentation), and **Twilio** telephony support. See `rlse/v0.3.0/rlse-doc.md` for feature IDs and roadmap alignment.

---

## Features and fixes (engineering)

- **Askable Playground:** Internal surface to try **voice parameters** (synthesis, pacing, provider settings) and compare outcomes **per task type** — rlse-mgmt–approved low-risk addition for v0.3.0; see **Rlse-mgmt–approved additions** in `rlse-doc.md`.
- **Twilio support:** Telephony path extended for **Twilio**; integration and **test-call** flow (including **conference dial-in** for operator validation). **Wrapper code path** with minimal changes to the core telephony handler — rlse-mgmt–approved low-risk addition; see `rlse-doc.md` and app Twilio routes/pages.
- **Widget:** Client-side VAD and RNN-style noise reduction (AS-WIDGET / AS-WS 3-9, 3-10).
- **Performance:** Redis-backed Prisma read caching (opt-in via env); connection-path query work and slow-query logging; read-replica path improvements (AS-PERF items per rlse-doc).
- **Quality:** Perf regression CLI, baselines, and web/telephony regression suites (AS-PERF-3-8, 3-9); artifacts under `apps/askable/test-results/` and `rlse/v0.3.0/perf/`. **Release deployment baseline (2026-04-12):** `rlse/v0.3.0/perf/production-baselines/release-perf-deployment-baseline.json` — production `https://askable.gentic.in`, `siteId` askable-homepage, 3×5 turns; use for `perf:compare` at go/no-go (see `rlse-doc.md`). **Caveat:** `upstream.model.response.ms` currently **includes incoming data queue time**; document in `rlse-doc.md` — **fix in next release.**
- **Static assets:** `public/versions/release-latest/` is **tracked in git** so production can serve `/versions/release-latest/askable-ws.js` (fixes HTML MIME / 404 when embeds pointed at `release-latest` without deploy).

---

## Database

- Run migrations against the **target** database with production `DATABASE_URL` / `DIRECT_URL` as per repo workflow: `npm run db:migrate:deploy` (or `packages/database` deploy scripts with the correct dotenv).
- Confirm no pending migrations before deploy; document any one-off data fixes separately.

---

## Build, audit, tests (run before tag — capture logs)

From repo root (examples):

```bash
turbo run build --filter=askable
npm audit 2>&1 | tee apps/askable/test-results/audit.log
mkdir -p apps/askable/test-results/v0.3.0
VERSION_ID=v0.3.0 npm run preflight --workspace=askable 2>&1 | tee apps/askable/test-results/v0.3.0/test-run.log
```

**Audit:** Latest capture: `apps/askable/test-results/audit.log` — address critical/high per policy before production if required.

**Perf regression:** Run against staging/production URLs per `apps/askable/docs/perf-regression-framework.md`; compare to baseline id **`release-perf-deployment-baseline`** (file: `rlse/v0.3.0/perf/production-baselines/release-perf-deployment-baseline.json`). Store CLI output under `apps/askable/test-results/v0.3.0/perf-regression.log` (or paths under `rlse/v0.3.0/perf/production-regressions/` per framework defaults).

---

## Deploy and verify

1. Deploy Askable (and WS stack if split) via your pipeline (Vercel/Docker/CI) from the tagged commit.
2. Smoke: health or homepage; confirm widget script URLs return **200** and **JavaScript** `Content-Type` for `/versions/release-latest/askable-ws.js` (and versioned paths as used by customers).
3. Rollback: revert deploy; restore prior widget version under `public/versions/` if needed; migrate down only per runbook.

---

## Public notes

- Customer-facing summary: [../release-notes.md](../release-notes.md) (v0.3.0 section).

---

## Rollback (short)

- Revert application deploy to previous known-good image/commit.
- DB: follow team policy (resolve / backup restore); do not run ad hoc `migrate dev` on production.

---

## Open / follow-up

- **Go/no-go** recorded in `rlse/v0.3.0/rlse-doc.md` (2026-04-12); confirm perf compare log before production if policy requires.
- `npm audit`: resolve or document remaining high-severity items if policy requires.
- Prisma `validate` requires `DATABASE_URL` / `DIRECT_URL` in env when validating locally.
