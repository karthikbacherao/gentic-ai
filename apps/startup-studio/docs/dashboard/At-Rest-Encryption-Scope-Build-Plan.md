# At-Rest Encryption — Scope & Build Plan

**Domain:** Platform security — application-level encryption for LaunchOS user data  
**App:** `apps/startup-studio` (LaunchOS)  
**Parent scope:** [LaunchOS-Dashboard-Scope.md](./LaunchOS-Dashboard-Scope.md)  
**Technical design:** [At-Rest-Encryption-Technical-Design.md](./At-Rest-Encryption-Technical-Design.md)  
**Ops README (keys / rotation):** [At-Rest-Encryption-README.md](./At-Rest-Encryption-README.md)  
**Schema:** `apps/startup-studio/prisma/schema.prisma` → Postgres schema `gentic_startup_studio`  
**Prerequisite:** Prod + staging run `STARTUP_STUDIO_DB_MODE=prisma` against a real `DATABASE_URL` (memory mode cannot share encrypted persistence)  
**Status:** Implemented (crypto + stores + auth schema + backfill scripts); enable via env + migrate  
**Last status update:** 2026-11-13  
**Audience:** Engineering + ops — no founder-facing UI in MVP beyond optional health flag

**Status legend:** `Not started` · `In progress` · `Partial` · `Blocked` · `Done`

---

## 0. Decisions locked (pre-build)

| # | Topic | Decision |
| --- | --- | --- |
| 1 | **Threat model** | Protect against DB dump / leaked `DATABASE_URL` / shared-staging peek / disk theft. **Does not** protect against a compromised Cloud Run process that holds the KEK. |
| 2 | **Layering** | Keep host/disk encryption (Supabase / GCP). Add **application-level field encryption** so ciphertext is what lands in Postgres columns and (for files) object storage. |
| 3 | **Algorithm** | AES-256-GCM with authenticated associated data (AAD). Envelope format includes key version. |
| 4 | **Key hierarchy** | **KEK** in GCP Secret Manager or Cloud KMS. **DEK** generated per encrypt call (or per `(tenantId, userId)` cache) and wrapped by KEK. App never writes plaintext DEKs to DB. |
| 5 | **Where to encrypt** | Store / DB adapter boundaries only (`founder-fit/artifacts/store`, facts/events stores, auth prisma adapters, uploads, ideation research job store). Route handlers stay plaintext in-process. |
| 6 | **What stays plaintext** | Tenancy and routing keys: `id`, `tenantId`, `userId`, `stageId`, `artifactKey`, `factKey`, `namespace`, `status`, `eventType`, `version`, timestamps, enum-like progress fields. `passwordHash` stays hash-only (not reversible encryption). |
| 7 | **Lookup fields** | Fields used for equality search (`email`) get a separate **blind index** (`emailHash` = HMAC-SHA256 with a dedicated index key). Unique constraints move to the hash; ciphertext is not indexed for search. |
| 8 | **JSON columns** | Encrypt the whole JSON document as one opaque blob (string/bytes envelope). Do **not** attempt SQL filter/sort inside encrypted payloads. |
| 9 | **Dual-read during migration** | Readers accept legacy plaintext **or** envelope ciphertext until backfill completes; then fail closed on plaintext for encrypted fields. |
| 10 | **Memory mode** | Same encrypt/decrypt path when enabled; unit tests may set `LAUNCHOS_DATA_ENCRYPTION=off` for deterministic fixtures. |
| 11 | **Monorepo scope (v1)** | **LaunchOS / startup-studio only.** Extract reusable crypto helpers to `packages/lib` once the pattern is proven; other apps are out of v1. |
| 12 | **Session tokens** | Prefer **hash-at-rest** (lookup by hash of presented cookie), not reversible encryption — same family as passwords. |
| 13 | **Object storage** | Encrypt file bytes **before** Supabase upload (or enable bucket CMEK). DB metadata (`parseJson`, filename) follows the same field-encryption rules. |
| 14 | **Key separation** | Staging and production **must not** share the same KEK. Demo/shared-dev DB may use a dedicated staging KEK. |
| 15 | **Ops visibility** | `/api/health` may expose `encryption: "on" \| "off"` (never key material). |

---

## 1. Goal

Ship **application-level at-rest encryption** so that:

1. Founder stage artifacts, workspace facts/events, research job bodies, upload parses, and PII (email/name/waitlist) are **ciphertext in Postgres**.
2. Login and unique-email constraints still work via **blind indexes**.
3. Existing rows are **backfilled** without downtime (dual-read → fail-closed).
4. Keys can be **rotated** without rewriting the product surface.
5. Prod actually persists to Prisma (encryption is useless while Cloud Run runs `dbMode: memory`).

```
┌──────────────┐     plaintext      ┌─────────────────────┐
│ API routes / │ ─────────────────► │ Store / DB adapters │
│ agents / UI  │ ◄───────────────── │ encrypt on write    │
└──────────────┘     plaintext      │ decrypt on read     │
                                    └──────────┬──────────┘
                                               │ ciphertext + keyVersion
                                               ▼
                                    ┌─────────────────────┐
                                    │ Postgres / Supabase │
                                    │ (disk TDE still on) │
                                    └─────────────────────┘
                                               ▲
                                    ┌──────────┴──────────┐
                                    │ KEK: Secret Manager │
                                    │ / Cloud KMS         │
                                    └─────────────────────┘
```

---

## 2. Threat model & non-goals

### 2.1 In scope threats

| Threat | Mitigated by |
| --- | --- |
| Postgres backup / dump leaked | Field ciphertext without KEK |
| `DATABASE_URL` credential stolen | Same |
| Ops engineer browsing staging tables | Ciphertext; staging uses non-prod KEK |
| Disk / snapshot theft | App crypto + existing host encryption |

### 2.2 Out of scope / residual risk

| Threat | Notes |
| --- | --- |
| Compromised Cloud Run + env/KMS IAM | Attacker can decrypt as the app can |
| XSS / session theft | Separate app-security work |
| Zero-knowledge client-only keys | Would break agents that must read artifacts server-side |
| SQL analytics on encrypted JSON | Intentionally impossible; project plaintext facts only when needed |

---

## 3. Data inventory

### 3.1 Encrypt (v1)

| Priority | Model | Fields | Notes |
| --- | --- | --- | --- |
| **P1** | `FounderStageArtifact` | `payload` | Bulk of founder IP (Phases 1–4+) |
| **P1** | `FounderWorkspaceFact` | `value` | Agent-readable projections |
| **P1** | `FounderWorkspaceEvent` | `payload` | Audit / agent write log |
| **P2** | `StartupStudioUser` | `email`, `name` | Add `emailHash` for login + `@@unique` |
| **P2** | `StartupStudioWaitlist` | `email`, `background`, `stage`, `bottleneck`, `metadata` | Add `emailHash` if unique-by-email remains |
| **P2** | `StartupStudioSession` | `token` → store **hash** only | Present cookie hashed for lookup |
| **P2** | `StartupStudioEvent` | `userAgent`, `properties` (optional `path` / `referrer`) | Lower sensitivity; include if “all user data” is strict |
| **P3** | `FounderUpload` | `filename`, `parseJson` | Plus **blob body** encryption before put |
| **P3** | `IdeationResearchJob` | `taskSnapshot`, `researchBrief`, `planText`, `reportText`, `reportCitations`, `providerMeta`, `error` | Long-form founder/market text |

### 3.2 Leave plaintext

| Model | Fields | Why |
| --- | --- | --- |
| All | `id`, `tenantId`, `userId`, `createdAt`, `updatedAt` | Isolation, joins, TTL |
| Artifacts | `stageId`, `artifactKey`, `version`, `status`, `lockedAt` | Gates & listing |
| Facts | `factKey`, `namespace`, `status`, `sourceArtifactKey`, `sourceVersion` | Lookups |
| Progress | All columns | Workflow enums only |
| User | `passwordHash`, `role` | Hash / RBAC |
| Research job | `status`, `providerId`, `externalId`, `parentExternalId`, `lastEventId`, `extractedIdeaIds` | Job machine + vendor ids |

### 3.3 Object storage

| Asset | Decision |
| --- | --- |
| Resume / interview / MR uploads in `LAUNCHOS_UPLOAD_BUCKET` | Encrypt bytes before upload **or** enable Supabase/GCP CMEK; prefer app-side encrypt so bucket listing alone is useless |
| `storageKey` | Opaque path; may keep plaintext path components `tenantId/userId/...` for ops isolation **or** randomize object names and keep mapping encrypted in DB |

---

## 4. Technical design (summary)

Full contracts, APIs, schema diffs, store wiring, backfill/rotation algorithms, and test plan live in **[At-Rest-Encryption-Technical-Design.md](./At-Rest-Encryption-Technical-Design.md)**.

Highlights:

- AES-256-GCM envelopes (`enc:v{n}.…`) with AAD binding; MVP uses versioned KEK-as-AES-key.
- Encrypt only at store / auth adapters; blind-index emails; hash session tokens.
- Dual-read → fail-closed backfill; staging/prod separate KEKs.
- Module home v1: `apps/startup-studio/src/lib/crypto/` (lift to `packages/lib` later).

---

## 5. Build plan

| ID | Work item | Owner area | Depends on | Est. | Status | Exit criteria |
| --- | --- | --- | --- | --- | --- | --- |
| **E0** | Confirm prod/staging `dbMode=prisma` + dedicated KEKs in Secret Manager | Ops / Cloud Run env | — | 0.5d | Partial | Code ready; prod still needs prisma + secrets mounted |
| **E1** | Crypto module + unit tests (envelope, AAD, dual-read detector, blind index) | `src/lib/crypto` | — | 1–2d | Done | Vitest round-trip; refuse tampered ciphertext |
| **E2** | Wire P1 stores: artifacts, facts, events | founder-fit + workspace stores | E1 | 1–2d | Done | New writes ciphertext when encryption on |
| **E3** | Schema: `emailHash`, session `tokenHash`; auth + waitlist adapters | prisma + auth | E1 | 1–2d | Done | Migration `20261113120000_at_rest_encryption_auth` |
| **E4** | P2 analytics event optional fields | analytics prisma path | E1 | 0.5–1d | Done | `userAgent` + `properties` enveloped when flag on |
| **E5** | P3 uploads: DB fields + blob encrypt-before-put | uploads + blob-storage | E1 | 1–2d | Done | filename/parseJson + blob body |
| **E6** | P3 ideation research job fields | ideation job-store | E1 | 1d | Done | Sensitive job text/JSON fields |
| **E7** | Backfill script + staging dry-run + prod runbook | scripts | E2–E6 | 1–2d | Done | `npm run db:backfill-encryption` |
| **E8** | Key rotation docs + re-encrypt job | ops + scripts | E7 | 1d | Done | `npm run db:reencrypt-key-version` |
| **E9** | Health flag, logging redaction, security checklist | health + logging | E1 | 0.5d | Partial | Health exposes encryption flags; full log redaction still light |

**MVP ship gate:** E0–E3 + E7 for P1 columns (artifacts/facts/events) + user/session PII.  
**Full “all user data” gate:** MVP + E4–E6 + E8–E9.

**Rough calendar:** 8–14 engineering days depending on KMS vs env-key MVP and blob CMEK vs app encrypt.

---

## 6. Acceptance criteria

| ID | Criterion | Status |
| --- | --- | --- |
| **AC1** | With encryption on, `FounderStageArtifact.payload` (and facts/events) are not human-readable JSON in SQL | Not started |
| **AC2** | Application APIs / dashboard still return decrypted payloads for the owning session | Not started |
| **AC3** | Demo + normal login succeed via `emailHash`; plaintext email not required for `WHERE` | Not started |
| **AC4** | Session cookie validates against `tokenHash`; raw token not stored | Not started |
| **AC5** | Backfill converts legacy plaintext rows; after fail-closed, plaintext write/read rejected | Not started |
| **AC6** | Staging and prod use different KEKs | Not started |
| **AC7** | Unit tests cover encrypt/decrypt, tamper detection, blind index stability, dual-read | Not started |
| **AC8** | Upload round-trip works with encrypted blob + encrypted `parseJson` | Not started |
| **AC9** | Prod health reports `dbMode: prisma` and `encryption: on` | Not started |
| **AC10** | Rotation: new version encrypts; old version still decrypts until retired | Not started |

---

## 7. Out of scope (this program)

- Client-side / zero-knowledge encryption where the server cannot read artifacts
- Encrypting `tenantId` / `userId` / stage machine fields
- SQL search, sort, or partial match on encrypted JSON
- Field encryption for other monorepo apps (`askable`, `dashboard`, `gentic-starter`, …) in v1
- Replacing password hashing with reversible encryption
- Relying on Supabase transparent disk encryption alone as “done”
- Founder-facing “encryption settings” UI
- Changing Phase product UX or CMS copy (except incidental error strings if decrypt fails)

### 7.1 Future items / known gaps

Full residual-risk list: [At-Rest-Encryption-Technical-Design.md §15](./At-Rest-Encryption-Technical-Design.md) · ops summary: [At-Rest-Encryption-README.md §12](./At-Rest-Encryption-README.md).

| Item | Notes |
| --- | --- |
| Fail-closed + prod prisma gate | Ops: flip policy after backfill; keep health green |
| Fail boot if encryption on without KEK/blind key | Prevent silent misconfig |
| Extend re-encrypt to all encrypted tables | Script today: artifacts, facts, users only |
| Log redaction + ban raw Prisma writes | Close bypass / leak paths |
| Opaque blob object keys | Path still leaks tenant/user/filename |
| Encrypt analytics `path` / `referrer` | Left plaintext in v1 |
| Per-tenant KEKs / per-row DEK + KMS | Stronger isolation / compliance |
| Decrypt audit trail | Counts only — never plaintext |
| Platform package adoption | Roll `packages/lib` crypto into other apps |
| CMEK on Supabase + GCP backups | Defense in depth beside app crypto |

---

## 8. Ops runbook (draft)

### 8.1 Enable on an environment

1. Create KEK (and blind-index key) in Secret Manager.
2. Mount on Cloud Run: `LAUNCHOS_DATA_ENCRYPTION=on`, version, KEK, blind index key.
3. Deploy build with crypto module.
4. Verify `/api/health` → `dbMode: prisma`, `encryption: on`.
5. Smoke: login demo, open a stage with artifacts, confirm SQL spot-check is ciphertext.
6. Run backfill dry-run → apply → enable fail-closed.

### 8.2 Rotate KEK

1. Create version N+1; add N to prior map.
2. Deploy env change (no code required if versions are env-driven).
3. Optionally run re-encrypt job.
4. After metrics show zero rows on N, remove N from prior map.

### 8.3 Incident: plaintext found after fail-closed

1. Treat as bug — identify store path that bypassed encrypt.
2. Re-run backfill for affected table.
3. Rotate KEK if plaintext may have leaked via backups.

---

## 9. Dependencies & blockers

| Item | Impact |
| --- | --- |
| Prod currently observed `dbMode: memory` (2026-11-13 health check) | **Blocker for real at-rest benefit** — fix Cloud Run env before claiming encryption protects prod data |
| Shared staging/dev database | Migrations and backfills affect shared data; use staging KEK only; coordinate wipe/seed scripts |
| Prisma `Json` typing | Envelope may be stored as JSON string; document read/write helpers so raw Prisma bypasses are rare |

---

## 10. References

- Technical design: [At-Rest-Encryption-Technical-Design.md](./At-Rest-Encryption-Technical-Design.md)
- Ops README (generate / SM / rotate keys): [At-Rest-Encryption-README.md](./At-Rest-Encryption-README.md)
- LaunchOS schema: `apps/startup-studio/prisma/schema.prisma`
- Artifact store: `apps/startup-studio/src/lib/founder-fit/artifacts/store.ts`
- Auth service: `apps/startup-studio/src/lib/auth/service.ts`
- DB config / mode: `apps/startup-studio/src/lib/db/config.ts`
- Blob storage: `apps/startup-studio/src/lib/founder-fit/storage/blob-storage.ts`
- Health: `apps/startup-studio/src/app/api/health/route.ts`
- Related product scopes: [LaunchOS-Dashboard-Scope.md](./LaunchOS-Dashboard-Scope.md)

---

## 11. Status rollup

| Slice | Scope | Status |
| --- | --- | --- |
| **E0** Env / prisma prod | Ops prerequisite | Partial (ops) |
| **MVP** Crypto + P1 stores + auth PII + backfill | E1–E3, E7 | Done (code) |
| **Full user data** Analytics + uploads + research jobs | E4–E6 | Done (code) |
| **Hardening** Rotation + health + redaction | E8–E9 | Partial |
