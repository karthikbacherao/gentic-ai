# At-Rest Encryption — Technical Design

**App:** `apps/startup-studio` (LaunchOS)  
**Scope / build plan:** [At-Rest-Encryption-Scope-Build-Plan.md](./At-Rest-Encryption-Scope-Build-Plan.md)  
**Ops README (keys / rotation):** [At-Rest-Encryption-README.md](./At-Rest-Encryption-README.md)  
**Parent product scope:** [LaunchOS-Dashboard-Scope.md](./LaunchOS-Dashboard-Scope.md)  
**Schema:** `apps/startup-studio/prisma/schema.prisma` → `gentic_startup_studio`  
**Status:** Implemented in code (enable with env + migrate + backfill)  
**Last status update:** 2026-11-13

---

## 1. Design principles

| Principle | Implication |
| --- | --- |
| Encrypt at the edge | Only store adapters / Prisma auth adapters touch ciphertext; routes & agents see plaintext |
| Fail closed after migrate | Dual-read during backfill; then reject unexpected plaintext |
| Preserve query shape | Tenancy keys, artifact keys, statuses stay plaintext; searchable PII uses blind indexes |
| Self-describing ciphertext | Envelope carries key version; no parallel meta column required for MVP |
| AAD binding | Ciphertext authenticated to table/column/tenant/user/(row or logical key) |
| Env-driven keys | Staging ≠ prod KEKs; tests can disable encryption |
| Minimal schema churn | Prefer storing envelope strings in existing `Json`/`String` columns over wholesale renames |
| Hash sessions | Session cookies stored as hashes, not reversible ciphertext |
| No SQL over secrets | Never `WHERE payload->>'…'` on encrypted JSON |

---

## 2. System context

```
┌──────────────────┐
│ Next.js routes / │  plaintext AuthUser, artifacts, facts
│ agents / UI      │
└────────┬─────────┘
         │
         ▼
┌──────────────────────────────────────────────────────────┐
│ Store layer (sole encrypt/decrypt boundary)              │
│  artifacts/store · workspace-memory/facts · events       │
│  auth-prisma / auth-memory · uploads · ideation job-store│
│  blob-storage (file bytes)                               │
└────────┬───────────────────────────────────┬─────────────┘
         │ ciphertext                        │ unwrap KEK
         ▼                                   ▼
┌─────────────────────┐           ┌─────────────────────┐
│ Postgres            │           │ Secret Manager /    │
│ gentic_startup_studio│          │ Cloud KMS (KEK +    │
│ + Supabase Storage  │           │ blind-index key)    │
└─────────────────────┘           └─────────────────────┘
```

### 2.1 Runtime modes

| Mode | Behavior |
| --- | --- |
| `LAUNCHOS_DATA_ENCRYPTION=off` | Stores write/read plaintext (unit tests, emergency) |
| `on` + dual-read | Encrypt writes; decrypt envelopes; accept legacy plaintext with metric |
| `on` + fail-closed | Encrypt writes; decrypt envelopes; **reject** legacy plaintext |

`STARTUP_STUDIO_DB_MODE=memory` still runs the same encrypt path when encryption is on (in-process Maps hold envelopes). Persistence across instances still requires `prisma`.

### 2.2 Trust boundary

| Inside boundary (may see plaintext) | Outside boundary (must see ciphertext / hash) |
| --- | --- |
| Request handlers after auth | Postgres rows for encrypted columns |
| In-process LLM / extract agents | Supabase object bodies (when app-side blob encrypt is on) |
| Server logs **must not** dump payloads | Backups, SQL consoles, BI tools |

---

## 3. Module layout

```
apps/startup-studio/src/lib/crypto/          # v1 home (lift to packages/lib later)
  types.ts                                  # Envelope, FieldContext, errors
  keys.ts                                   # resolveKek(version), blindIndexKey, cache
  envelope.ts                               # pack / parse / isEnvelope
  aead.ts                                   # AES-256-GCM encrypt/decrypt Buffer
  at-rest.ts                                # encryptJson/decryptJson/encryptString/…
  blind-index.ts                            # HMAC-SHA256 hex
  config.ts                                 # LAUNCHOS_DATA_* parsing
  # redact.ts                             # NOT SHIPPED YET — see §15 gaps

apps/startup-studio/scripts/
  backfill-at-rest-encryption.ts            # P1→P3 column scanner (+ .mjs env loader)
  reencrypt-at-rest-key-version.ts          # rotation upgrade (partial table coverage — §15)

# Call sites (modify, do not fork):
  lib/founder-fit/artifacts/store.ts
  lib/workspace-memory/facts.ts
  lib/workspace-memory/events.ts
  lib/db/auth-prisma.ts
  lib/db/auth-memory.ts
  lib/db/prisma-service.ts                  # waitlist
  lib/founder-fit/uploads/store.ts
  lib/founder-fit/storage/blob-storage.ts
  lib/ideation/research/job-store.ts
  app/api/health/route.ts
  prisma/seed.ts
```

---

## 4. Cryptographic design

### 4.1 MVP algorithm choice

| Item | Choice |
| --- | --- |
| AEAD | AES-256-GCM |
| IV | 96-bit random per encrypt (`crypto.randomBytes(12)`) |
| Key material (MVP) | Versioned **KEK used directly as AES key** (32 bytes). Simpler ops; envelope still versioned. |
| Hardening (post-MVP) | True envelope: random DEK per record, DEK wrapped by KMS KEK, store `wrappedDek` in envelope |
| Blind index | HMAC-SHA256(key=blindIndexKey, msg=normalizedEmail) → hex |
| Session at-rest | SHA-256 (or HMAC) of raw token → `tokenHash`; cookie still carries raw token |

### 4.2 Envelope wire format

UTF-8 string (also valid as a JSON string scalar when stored in `Json` columns):

```text
enc:v{version}.{iv_b64url}.{ct_b64url}.{tag_b64url}
```

| Segment | Meaning |
| --- | --- |
| `enc:` | Magic prefix for `isEnvelope` |
| `v{version}` | Integer key version used to encrypt |
| `iv` | 12-byte IV, base64url |
| `ct` | Ciphertext, base64url |
| `tag` | 16-byte GCM tag, base64url |

**Detection:** `isEnvelope(value)` true iff string matches  
`/^enc:v\d+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/`.

For `Json` columns that previously stored objects: after encryption the column holds a **JSON string** (Prisma `Json` = string scalar). `decryptJson` parses envelope → UTF-8 → `JSON.parse`. Dual-read: if value is object/array, treat as legacy plaintext JSON.

### 4.3 AAD (additional authenticated data)

```ts
type FieldContext = {
  table: string;       // e.g. 'founder_stage_artifact'
  column: string;      // e.g. 'payload'
  tenantId: string;
  userId: string;
  /** Prefer stable row id; if unavailable at encrypt time use logicalKey */
  rowId?: string;
  logicalKey?: string; // e.g. `${artifactKey}:v${version}` or factKey
};

aad = [
  'gentic_startup_studio',
  ctx.table,
  ctx.column,
  ctx.tenantId,
  ctx.userId,
  ctx.rowId ?? ctx.logicalKey ?? '',
].join('|');
```

GCM auth fails if ciphertext is copied across tenants/columns. Create flows that lack `rowId` **must** pass `logicalKey` and keep the same key on update/decrypt.

**Recommended create pattern for artifacts:**

1. Allocate `id` in app (`cuid` / `art_…`) before insert **or**
2. Encrypt with `logicalKey = artifactKey + ':' + version`, store, never change that binding for the row’s lifetime.

### 4.4 Public API (`at-rest.ts`)

```ts
export function isDataEncryptionEnabled(): boolean;

export function encryptString(plaintext: string, ctx: FieldContext): string;
export function decryptString(stored: string, ctx: FieldContext): string;

export function encryptJson(value: unknown, ctx: FieldContext): string;
export function decryptJson(stored: unknown, ctx: FieldContext): unknown;

export function encryptBytes(buf: Buffer, ctx: FieldContext): Buffer; // binary envelope or length-prefixed
export function decryptBytes(buf: Buffer, ctx: FieldContext): Buffer;

export function blindIndexEmail(email: string): string;
export function hashSessionToken(rawToken: string): string;

/** Read path with migration policy */
export function decodeStoredString(
  stored: string,
  ctx: FieldContext,
  policy: 'dual-read' | 'fail-closed',
): string;

export function decodeStoredJson(
  stored: unknown,
  ctx: FieldContext,
  policy: 'dual-read' | 'fail-closed',
): unknown;
```

Errors:

| Error | When |
| --- | --- |
| `EncryptionDisabledError` | Encrypt called but misconfigured keys while flag `on` |
| `DecryptionFailedError` | Bad tag / wrong AAD / unknown version |
| `PlaintextForbiddenError` | Fail-closed + non-envelope value |
| `UnknownKeyVersionError` | Envelope version not in current+prior map |

### 4.5 Key resolution (`keys.ts`)

```ts
type Keyring = {
  currentVersion: number;
  /** version → 32-byte key */
  keys: Map<number, Buffer>;
};

function loadKeyring(): Keyring {
  // LAUNCHOS_DATA_KEK = base64 32 bytes for currentVersion
  // LAUNCHOS_DATA_KEK_PRIOR = JSON { "1": "<b64>", "2": "<b64>" }
  // Optional later: LAUNCHOS_DATA_KEK_RESOURCE → KMS decrypt into cache
}
```

Encrypt always uses `currentVersion`. Decrypt selects `keys.get(version)` from envelope.

**Blind index key** is independent (`LAUNCHOS_DATA_BLIND_INDEX_KEY`); rotating it requires re-hashing all emails (separate migration) — treat as rare/break-glass.

### 4.6 Config (`config.ts`)

| Env | Type | Notes |
| --- | --- | --- |
| `LAUNCHOS_DATA_ENCRYPTION` | `on` \| `off` | Default: `on` when `NODE_ENV=production` && prisma mode; else `off` unless set |
| `LAUNCHOS_DATA_ENCRYPTION_POLICY` | `dual-read` \| `fail-closed` | Default `dual-read` until backfill done |
| `LAUNCHOS_DATA_KEK` | base64 | Required if encryption on (MVP) |
| `LAUNCHOS_DATA_KEK_VERSION` | int | Default `1` |
| `LAUNCHOS_DATA_KEK_PRIOR` | JSON map | Optional |
| `LAUNCHOS_DATA_BLIND_INDEX_KEY` | base64 | Required if encryption on and auth PII encrypted |
| `LAUNCHOS_DATA_KEK_RESOURCE` | string | Future KMS |

Health payload addition:

```json
{
  "encryption": "on",
  "encryptionPolicy": "dual-read",
  "encryptionKeyVersion": 1
}
```

Never echo key material.

---

## 5. Prisma schema changes

### 5.1 Users

```prisma
model StartupStudioUser {
  id           String   @id @default(cuid())
  tenantId     String
  userId       String
  /// AES-GCM envelope of normalized email
  email        String
  /// HMAC blind index for login + uniqueness
  emailHash    String
  /// AES-GCM envelope of display name
  name         String
  passwordHash String
  role         String   @default("founder")
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt
  sessions     StartupStudioSession[]

  @@unique([tenantId, emailHash])
  @@unique([tenantId, userId])
  @@index([tenantId])
  @@map("users")
  @@schema("gentic_startup_studio")
}
```

Migration steps (shared staging caution):

1. Add nullable `emailHash`.
2. Backfill `emailHash = blindIndex(email)` while email still plaintext.
3. Encrypt `email` / `name` in place (app backfill).
4. Alter `emailHash` to `NOT NULL`; drop `@@unique([tenantId, email])`; add `@@unique([tenantId, emailHash])`.

### 5.2 Sessions

```prisma
model StartupStudioSession {
  id         String   @id @default(cuid())
  tenantId   String
  userId     String
  userPk     String
  tokenHash  String   @unique
  expiresAt  DateTime
  createdAt  DateTime @default(now())
  // …
}
```

- `createSession`: store `hashSessionToken(token)`; return raw token once to cookie setter.
- `findSessionByToken`: hash cookie → lookup `tokenHash`.
- Existing sessions: invalidate (logout all) **or** dual-read raw token column during cutover window then drop `token`.

### 5.3 Waitlist

Mirror user pattern: add `emailHash`; encrypt `email`, survey strings, `metadata` (JSON envelope).

### 5.4 Artifact / fact / event / upload / job columns

**No rename required for MVP.** Store envelope string in existing `Json` or `String` columns via store-layer encode.

Optional clarity migration (later):

```prisma
payload   Json     // documented as envelope string | legacy object during dual-read
```

### 5.5 Migration discipline

- Schema under `apps/startup-studio/prisma/` (not `packages/database`).
- Shared staging DB: coordinate with team; run backfill with staging KEK only.
- Produce `check_this.sql` / notification artifacts per repo prisma-migrations skill conventions adapted to this app’s prisma root.

---

## 6. Store integration contracts

### 6.1 Artifacts (`founder-fit/artifacts/store.ts`)

```ts
const ctx = {
  table: 'founder_stage_artifact',
  column: 'payload',
  tenantId,
  userId,
  rowId: row.id,
  logicalKey: `${artifactKey}:v${version}`,
};

// write
payload: encryptJson(input.payload, ctx)

// read
payload: decodeStoredJson(row.payload, ctx, policy)
```

Apply in memory branch and prisma branch identically.

### 6.2 Facts / events

| Store | Column | `logicalKey` |
| --- | --- | --- |
| `facts.ts` | `value` | `factKey` |
| `events.ts` | `payload` | `eventType` + createdAt iso if no id yet; prefer encrypt after create with `rowId` |

### 6.3 Auth adapters

| Method | Change |
| --- | --- |
| `findUserByEmail` | Compute `emailHash`; query `tenantId_emailHash`; decrypt email/name for `UserRecord` |
| `createUser` | Persist `emailHash`, encrypted email/name |
| `createSession` | Persist `tokenHash` |
| `findSessionByToken` | Hash then lookup |
| Memory auth | Same transforms so tests mirror prod |

`UserRecord.email` / `.name` remain **plaintext in memory** after decrypt (API contract unchanged).

### 6.4 Uploads + blobs

**DB (`FounderUpload`):** encrypt `filename`, `parseJson`.

**Blob body:**

```ts
// put
const cipher = encryptBytes(body, {
  table: 'founder_upload_blob',
  column: 'body',
  tenantId,
  userId,
  logicalKey: storageKey,
});
await storage.upload(storageKey, cipher, { contentType: 'application/octet-stream' });

// get
const raw = await storage.download(storageKey);
return decryptBytes(raw, { … same ctx … });
```

Keep original `mimeType` in DB (plaintext) for Content-Type on download response after decrypt.

### 6.5 Ideation research jobs

Encrypt listed text/JSON fields on create/update; decrypt on read in `job-store.ts` only. Status machine fields stay plaintext for indexes.

### 6.6 Bypass prohibition

No route may call `getPrisma().founderStageArtifact.*` with raw payloads except:

- backfill scripts
- explicitly documented maintenance tools

Add a short codeowner / lint note in PR checklist; optional ESLint restriction later.

---

## 7. Auth & session flows (sequence)

### 7.1 Sign-in

```
Client → POST /api/auth/login { tenantId, email, password }
  → blindIndexEmail(normalize(email))
  → findUnique({ tenantId, emailHash })
  → verifyPassword(password, passwordHash)
  → decrypt email/name → AuthUser
  → rawToken = createSessionToken()
  → insert session { tokenHash: hash(rawToken), … }
  → Set-Cookie(rawToken)
```

### 7.2 Session resume

```
Cookie rawToken
  → hash(rawToken) → find session
  → load user by tenantId+userId
  → decrypt email/name → AuthUser
```

### 7.3 Seed / ensureDemoUser

Must write `emailHash` + encrypted fields using the **same** helpers as runtime. Seed scripts load env via existing `scripts/load-env.mjs` patterns.

---

## 8. Backfill & rotation algorithms

### 8.1 Backfill (`backfill-at-rest-encryption.ts`)

```
for each target in [artifacts.payload, facts.value, events.payload, …]:
  cursor = null
  loop:
    rows = SELECT id, … ORDER BY id ASC LIMIT batch WHERE id > cursor
    for row:
      if isEnvelope(row.field): already++
      else:
        pt = row.field  // legacy
        ct = encrypt*(pt, ctx from row)
        UPDATE … SET field = ct WHERE id = row.id
        encrypted++
    cursor = last id
```

Flags: `--dry-run`, `--table=`, `--batch=100`, `--fail-on-error`.

Exit codes: `0` success; non-zero if `failed > 0`.

### 8.2 Enable fail-closed

1. Backfill counts `plaintext_remaining = 0` for MVP tables.
2. Set `LAUNCHOS_DATA_ENCRYPTION_POLICY=fail-closed`.
3. Redeploy.
4. Spot-check: insert artifact → SQL shows `enc:v…`; API still returns JSON.

### 8.3 Key rotation (KEK)

Ops runbook (commands, Secret Manager, checklist): [At-Rest-Encryption-README.md §6–§8 / §11](./At-Rest-Encryption-README.md). This section is the **design contract** the runbook implements.

#### Goals

| Goal | How |
| --- | --- |
| No downtime | Deploy dual keyring first: new writes use `v{n+1}`; old envelopes still decrypt via `LAUNCHOS_DATA_KEK_PRIOR` |
| No plaintext rewrite | Decrypt with old version → encrypt with current version; **same AAD / field context** |
| Retire old material | After every encrypted column shows `enc:v{current}`, drop prior map entry; then disable old SM versions |

#### Keyring contract

```
currentVersion = LAUNCHOS_DATA_KEK_VERSION
keys[currentVersion] = LAUNCHOS_DATA_KEK
keys[k] = LAUNCHOS_DATA_KEK_PRIOR[k]  for each prior version still needed
```

- **Encrypt** always uses `currentVersion` + `LAUNCHOS_DATA_KEK`.
- **Decrypt** reads `v{n}` from the envelope and looks up `keys.get(n)`; missing → `UnknownKeyVersionError`.
- Prior map may hold multiple historical versions during staggered re-encrypt.

#### Procedure (normal rotation)

```
1. Generate NEW_KEK (32-byte base64); add as new Secret Manager version.
2. Deploy dual keyring:
     LAUNCHOS_DATA_KEK = NEW_KEK
     LAUNCHOS_DATA_KEK_VERSION = N+1
     LAUNCHOS_DATA_KEK_PRIOR = { …existing priors…, "N": OLD_KEK }
3. Smoke: /api/health shows encryptionKeyVersion = N+1; login + load an artifact stage.
4. Re-encrypt job (below) until upgraded ≈ 0 for covered tables.
5. Confirm DB: no (or zero) enc:vN. remaining for every encrypted column.
6. Redeploy with version N removed from PRIOR (clear PRIOR when empty).
7. Disable/destroy old SM secret versions only after step 6; keep offline break-glass backup.
```

**Do not** point `LAUNCHOS_DATA_KEK` at the new key without putting the old key in `PRIOR` first — live `enc:vN` rows become undecryptable.

#### Re-encrypt algorithm (`reencrypt-at-rest-key-version.ts`)

```
current = LAUNCHOS_DATA_KEK_VERSION
for each covered row/column:
  if not isEnvelope(value) or parseEnvelope(value).version >= current:
    skip
  else:
    pt = decrypt(value, ctx)          // uses PRIOR or current via keyring
    ct = encrypt(pt, ctx)             // writes enc:v{current}
    UPDATE column = ct
```

Flags: `--dry-run`. Safe to run while the app serves traffic (dual decrypt). Re-run until `upgraded` is 0.

**MVP script coverage (today):**

| Table / columns | Covered by `db:reencrypt-key-version` |
| --- | --- |
| `FounderStageArtifact.payload` | Yes |
| `FounderWorkspaceFact.value` | Yes |
| `StartupStudioUser.email`, `.name` | Yes |
| Waitlist / workspace events / uploads / research jobs | **No** — after KEK bump, re-run backfill helpers or extend the script until those columns show `enc:v{current}` (§15.4) |

#### Verification

1. Health: `encryption: on`, `encryptionKeyVersion` = new version.
2. SQL spot-check: sample artifacts / facts / users show `enc:v{new}.…`.
3. Login + dashboard read path still works.
4. Attempt decrypt of a known old envelope only while PRIOR still contains that version (staging drill).

#### Incident / emergency KEK rotation

Treat as normal rotation **plus**:

1. Assume the old KEK is compromised; rotate immediately (do not wait for a maintenance window).
2. Keep PRIOR only long enough to finish re-encrypt; retire the compromised version from PRIOR as soon as step 5 is green.
3. Rotate Cloud Run SA credentials / review Secret Manager accessors if the leak path included runtime identity.
4. Blind-index key: rotate only if email material or the HMAC key itself may have leaked (separate procedure below).

### 8.4 Blind-index key rotation (rare)

`LAUNCHOS_DATA_BLIND_INDEX_KEY` is independent of the KEK. Changing it invalidates every `emailHash` until rows are rewritten.

1. Prefer a maintenance window (MVP has no dual-hash period).
2. Add new blind-index secret version.
3. Recompute `users.emailHash` / `waitlist.emailHash` with the new HMAC for every row (one-off or extended backfill).
4. Point env at the new key; remove the old.
5. Do **not** rotate blind-index on the same cadence as the KEK unless required by incident.

Future hardening (not MVP): `emailHashV2` column + dual lookup, then swap unique constraint and drop v1.

---

## 9. Error handling & observability

| Event | Log (redacted) | User-facing |
| --- | --- | --- |
| Decrypt fail | `table`, `column`, `tenantId`, `userId`, `keyVersion`, error code | 500 / “Could not load secure data” |
| Plaintext forbidden | same + `policy=fail-closed` | 500 |
| Missing KEK at boot | fatal on first encrypt if encryption on | process should fail health checks |
| Dual-read plaintext hit | counter `encryption_plaintext_read_total{table}` | silent |

**Redaction:** `redact.ts` strips `payload`, `password`, `email`, `token`, envelope strings from structured logs.

---

## 10. Testing strategy

| Layer | Cases |
| --- | --- |
| Unit `aead` / `envelope` | Round-trip; tamper tag; wrong AAD; version parse |
| Unit `blind-index` | Normalization (`Demo@Gentic.in` ≡ `demo@gentic.in`); stability |
| Unit `decodeStored*` | Dual-read object JSON; fail-closed throws; envelope path |
| Store integration | Artifact upsert/get with encryption on; memory + prisma test mode |
| Auth | createUser → findByEmailHash → session hash round-trip |
| Script | Backfill dry-run on fixture DB |
| Regression | Existing PV / ideation vitest suites with `LAUNCHOS_DATA_ENCRYPTION=on` and test KEK |

Test KEK fixtures in `src/test-utils/setup-tests.ts` (fixed base64 keys, never production values).

---

## 11. Security checklist (pre-prod)

- [ ] Prod `dbMode=prisma`
- [ ] Prod KEK ≠ staging KEK
- [ ] Blind-index key set
- [ ] No KEK in git / CMS / client bundles (`NEXT_PUBLIC_*` forbidden for secrets)
- [ ] Backfill complete; policy `fail-closed`
- [ ] SQL spot-check: artifact payload not readable JSON
- [ ] Login + demo seed verified
- [ ] Old sessions invalidated or migrated
- [ ] Health shows encryption on + key version
- [ ] Log sampling shows no payload dumps

---

## 12. Resolved build decisions

| Topic | Decision |
| --- | --- |
| MVP key model | Versioned KEK-as-AES-key; DEK-per-row deferred |
| Envelope magic | `enc:v…` prefix |
| Json storage | Envelope as JSON string scalar |
| Session | `tokenHash` only |
| Email lookup | `emailHash` HMAC |
| Module home v1 | `apps/startup-studio/src/lib/crypto` (extract to `packages/lib` after prove-in) |
| Blob | App-side `encryptBytes` before Supabase put |
| Default prod policy after backfill | `fail-closed` |

---

## 13. Open points (resolved defaults)

| # | Question | Default |
| --- | --- | --- |
| 1 | Secret Manager raw key vs Cloud KMS wrap | Raw 32-byte secret in SM |
| 2 | Invalidate sessions on `token` → `tokenHash` | Yes — force re-login |
| 3 | Encrypt analytics `path` / `referrer`? | **No** in v1; only `userAgent` + `properties` |
| 4 | Randomize storage object names? | **No** — path still has `tenantId/userId/uuid/filename`; body encrypted |

---

## 14. References

- Ops README: [At-Rest-Encryption-README.md](./At-Rest-Encryption-README.md)
- Scope: [At-Rest-Encryption-Scope-Build-Plan.md](./At-Rest-Encryption-Scope-Build-Plan.md)
- Schema: `apps/startup-studio/prisma/schema.prisma`
- Artifact store: `apps/startup-studio/src/lib/founder-fit/artifacts/store.ts`
- Facts: `apps/startup-studio/src/lib/workspace-memory/facts.ts`
- Events: `apps/startup-studio/src/lib/workspace-memory/events.ts`
- Auth prisma: `apps/startup-studio/src/lib/db/auth-prisma.ts`
- Auth service: `apps/startup-studio/src/lib/auth/service.ts`
- Blob storage: `apps/startup-studio/src/lib/founder-fit/storage/blob-storage.ts`
- Health: `apps/startup-studio/src/app/api/health/route.ts`
- Password hashing (pattern reference): `apps/startup-studio/src/lib/auth/password.ts`

---

## 15. Known security gaps & residual risks (post-MVP check)

Quick review status (2026-11-13): crypto unit tests green; stores encrypt when `LAUNCHOS_DATA_ENCRYPTION=on`; backfill path proven on shared staging. Gaps below are **accepted for v1** unless marked as follow-up.

### 15.1 By design (not fixed by field encryption)

| Gap | Risk | Mitigation / follow-up |
| --- | --- | --- |
| Compromised Cloud Run + KEK IAM | Attacker decrypts all tenant data as the app can | Least-privilege SA; no KEK in images; rotate on incident |
| In-process plaintext | Routes, agents, LLMs see cleartext after decrypt | Threat model is dump/backup, not zero-knowledge |
| Third-party LLM / research providers | Founder text leaves the trust boundary in plaintext | Vendor DPA; minimize prompts; quarantine later |
| Shared staging/dev Postgres | One DB for local + staging; wrong KEK or shared KEK leaks across envs | **Never** use prod KEK on staging; separate SM secrets |

### 15.2 Crypto / key design gaps

| Gap | Risk | Follow-up |
| --- | --- | --- |
| KEK used directly as AES key (no per-row DEK) | One KEK unwrap decrypts every field | Envelope DEK-per-row + KMS wrap |
| No Cloud KMS asymmetric wrap | KEK bytes exist as env plaintext in the process | Move to KMS `Encrypt`/`Decrypt` or CMEK |
| Blind-index fallback `sha256(email)` when HMAC key unset | Weaker lookup token if ops forgets blind key | Fail boot when encryption `on` but blind key missing |
| Blind index not tenant-scoped in HMAC input | Same email → same hash across tenants (unique is still per-tenant) | Optional `HMAC(tenantId\|email)` |
| AAD often binds `logicalKey` not row id | Limited ciphertext-swap within same logical key | Prefer `rowId` after insert for all tables |

### 15.3 Coverage gaps (data still readable in DB/storage)

| Gap | Where | Follow-up |
| --- | --- | --- |
| Analytics `path` / `referrer` plaintext | `StartupStudioEvent` | Encrypt or drop PII-ish paths |
| `FounderStageProgress` plaintext | Intentional (enums only) | Keep |
| Object `storageKey` path leaks `tenantId` / `userId` / original filename | Supabase key | Opaque object names; map in encrypted DB row |
| Blob decrypt failure → treat as plaintext | `blob-storage.ts` dual-read always | Honor `fail-closed`; metric on fallback |
| Memory auth adapter never encrypts | `auth-memory.ts` | OK for tests; never use memory mode in prod |
| Encryption defaults **off** | `config.ts` | Prod checklist; consider fail-fast if `NODE_ENV=production` && prisma && flag unset |

### 15.4 Operational / engineering gaps

| Gap | Risk | Follow-up |
| --- | --- | --- |
| `redact.ts` / structured log redaction not shipped | Accidental `console.error` of payloads | Add redact helpers + lint; audit route logs |
| No ESLint/guard against raw `getPrisma().founderStageArtifact` writes | Bypass encrypt boundary | Codemod + lint rule; PR checklist |
| `db:reencrypt-key-version` only covers artifacts, facts, users | Waitlist / events / uploads / research jobs can stay on old version after rotation | Extend script to all encrypted tables |
| Health does not verify KEK present when `encryption=on` | Misconfigured deploy looks “on” until first write | Health probe: attempt dry encrypt or keyring load |
| `dual-read` may remain after backfill | Leftover plaintext keeps working forever | Flip `fail-closed` as hard gate |
| Prod historically `dbMode=memory` | Encryption irrelevant | Keep health green for `prisma` |
| Backfill/reencrypt scripts hold full KEK + plaintext | Laptop compromise during ops | Run from locked CI / bastion; wipe shell history |
| No decrypt audit trail | Hard to detect bulk exfil via app | Log decrypt counts by table (never plaintext) |

### 15.5 Recommended next hardening (priority)

1. Prod: `dbMode=prisma` + encryption `on` + **`fail-closed`** after backfill verified.  
2. Fail boot when encryption `on` but KEK / blind-index key missing or invalid.  
3. Extend re-encrypt script to waitlist, workspace events, uploads, research jobs.  
4. Ship log redaction + forbid raw Prisma writes to encrypted models.  
5. Opaque blob object keys; policy-aware blob dual-read.  
6. Per-row DEK + KMS (compliance path).
