# At-Rest Encryption — Ops README

**App:** `apps/startup-studio` (LaunchOS)  
**Scope:** [At-Rest-Encryption-Scope-Build-Plan.md](./At-Rest-Encryption-Scope-Build-Plan.md)  
**Tech design:** [At-Rest-Encryption-Technical-Design.md](./At-Rest-Encryption-Technical-Design.md)

This guide covers **generating keys**, **storing them in GCP Secret Manager**, **enabling encryption**, **backfilling**, and **rotating / versioning KEKs**.

---

## 1. Concepts

| Term | Meaning |
| --- | --- |
| **KEK** | 32-byte AES key (`LAUNCHOS_DATA_KEK`, base64). Encrypts field envelopes. |
| **Key version** | Integer in env (`LAUNCHOS_DATA_KEK_VERSION`) and in each ciphertext (`enc:v{n}.…`). |
| **Prior keys** | JSON map of older versions still needed to decrypt (`LAUNCHOS_DATA_KEK_PRIOR`). |
| **Blind-index key** | Separate 32-byte HMAC key for email lookup (`LAUNCHOS_DATA_BLIND_INDEX_KEY`). Rotate rarely (requires emailHash rewrite). |
| **Policy** | `dual-read` = accept legacy plaintext; `fail-closed` = reject plaintext after backfill. |

**Rules**

- Staging and production **must not** share the same KEK or blind-index key.
- KEK ≠ blind-index key.
- Cloud Run mounts secrets from Secret Manager; local CLI scripts read `.env*` / exported shell env (they do not fetch SM automatically).

---

## 2. Generate keys

```bash
# KEK (data encryption)
openssl rand -base64 32

# Blind-index key (emails) — different value
openssl rand -base64 32
```

Each command prints a base64 string that must decode to **exactly 32 bytes**.

---

## 3. Store in GCP Secret Manager

```bash
export PROJECT_ID=gentic-451209   # your project
gcloud config set project "$PROJECT_ID"

# Production examples
echo -n 'PASTE_KEK_BASE64' | gcloud secrets create launchos-data-kek \
  --data-file=- --replication-policy=automatic

echo -n 'PASTE_BLIND_INDEX_BASE64' | gcloud secrets create launchos-data-blind-index-key \
  --data-file=- --replication-policy=automatic

# Staging — separate secrets and values
echo -n 'STAGING_KEK' | gcloud secrets create launchos-data-kek-staging \
  --data-file=- --replication-policy=automatic
echo -n 'STAGING_BLIND' | gcloud secrets create launchos-data-blind-index-key-staging \
  --data-file=- --replication-policy=automatic
```

Add a new version later (does not delete old SM versions):

```bash
echo -n 'NEW_KEK_BASE64' | gcloud secrets versions add launchos-data-kek --data-file=-
```

Grant the Cloud Run runtime service account `roles/secretmanager.secretAccessor` on each secret.

---

## 4. Wire env (Cloud Run)

Mount secrets as env vars and set non-secret flags:

| Env | Example | Notes |
| --- | --- | --- |
| `STARTUP_STUDIO_DB_MODE` | `prisma` | Required — memory mode cannot persist ciphertext usefully |
| `LAUNCHOS_DATA_ENCRYPTION` | `on` | |
| `LAUNCHOS_DATA_ENCRYPTION_POLICY` | `dual-read` then `fail-closed` | |
| `LAUNCHOS_DATA_KEK` | from Secret Manager | current encrypt key |
| `LAUNCHOS_DATA_KEK_VERSION` | `1` | bump on rotation |
| `LAUNCHOS_DATA_KEK_PRIOR` | `{"1":"<old-b64>"}` | only after rotation |
| `LAUNCHOS_DATA_BLIND_INDEX_KEY` | from Secret Manager | |

Example:

```bash
gcloud run services update startup-studio \
  --region=us-central1 \
  --update-secrets=LAUNCHOS_DATA_KEK=launchos-data-kek:latest,LAUNCHOS_DATA_BLIND_INDEX_KEY=launchos-data-blind-index-key:latest \
  --update-env-vars=LAUNCHOS_DATA_ENCRYPTION=on,LAUNCHOS_DATA_ENCRYPTION_POLICY=dual-read,LAUNCHOS_DATA_KEK_VERSION=1,STARTUP_STUDIO_DB_MODE=prisma
```

Verify:

```bash
curl -s https://launchos.gentic.in/api/health
# "dbMode":"prisma", "encryption":"on", "encryptionKeyVersion":1
```

### Local CLI (migrate / backfill)

Scripts load `.env` / `.env.development` / `.env.local` via `scripts/load-env.mjs`. Prefer **`.env.local`** (gitignored) or shell export from GCP:

```bash
export LAUNCHOS_DATA_ENCRYPTION=on
export LAUNCHOS_DATA_KEK="$(gcloud secrets versions access latest --secret=launchos-data-kek-staging)"
export LAUNCHOS_DATA_BLIND_INDEX_KEY="$(gcloud secrets versions access latest --secret=launchos-data-blind-index-key-staging)"
export LAUNCHOS_DATA_KEK_VERSION=1
export LAUNCHOS_DATA_ENCRYPTION_POLICY=dual-read
```

Use the **same** KEK the target environment’s app will use, or that env cannot decrypt the rows you write.

---

## 5. First-time enable + backfill

From `apps/startup-studio`:

```bash
# 1. Schema (emailHash, tokenHash — invalidates sessions)
npm run db:migrate

# 2. Dry-run then apply (loads .env*)
npm run db:backfill-encryption -- --dry-run
npm run db:backfill-encryption

# Optional: one table
npm run db:backfill-encryption -- --table=artifacts

# 3. After plaintext remaining = 0, fail closed (Cloud Run + local)
# LAUNCHOS_DATA_ENCRYPTION_POLICY=fail-closed
```

Successful backfill looks like: `failed: 0` for each table; re-run should show `already` counts rising.

Spot-check in SQL: artifact `payload` should look like `enc:v1.…`, not readable JSON. Login/dashboard should still work.

---

## 6. Key versioning model

Ciphertext format:

```text
enc:v{version}.{iv}.{ciphertext}.{tag}
```

| Operation | Behavior |
| --- | --- |
| **Encrypt (new writes)** | Always uses `LAUNCHOS_DATA_KEK` + `LAUNCHOS_DATA_KEK_VERSION` |
| **Decrypt** | Reads `v{n}` from envelope; loads that version from current KEK **or** `LAUNCHOS_DATA_KEK_PRIOR` |
| **Re-encrypt job** | Decrypt with old version → encrypt with current version (same AAD) |

`LAUNCHOS_DATA_KEK_PRIOR` example after moving from v1 → v2:

```bash
LAUNCHOS_DATA_KEK_VERSION=2
LAUNCHOS_DATA_KEK=<new-v2-base64>
LAUNCHOS_DATA_KEK_PRIOR={"1":"<old-v1-base64>"}
```

Keep every version that still appears in the database until re-encrypt finishes and you confirm zero rows on that version.

---

## 7. Rotate the KEK (normal path)

Do this when you want a new encrypting key without downtime. Design contract (keyring, algorithm, coverage gaps, incident path): [At-Rest-Encryption-Technical-Design.md §8.3](./At-Rest-Encryption-Technical-Design.md).

**Order matters:** deploy dual keyring (new encrypt + prior decrypt) → re-encrypt → drop prior. Never swap `LAUNCHOS_DATA_KEK` to a new value without putting the old key in `LAUNCHOS_DATA_KEK_PRIOR` first.

### Step A — Create the new key

```bash
NEW_KEK="$(openssl rand -base64 32)"
echo -n "$NEW_KEK" | gcloud secrets versions add launchos-data-kek --data-file=-
# Keep OLD_KEK available (previous SM version or your password manager)
```

### Step B — Deploy dual keyring (app can decrypt old + encrypt new)

Set on Cloud Run (and local if you re-encrypt from laptop):

```bash
LAUNCHOS_DATA_KEK=<NEW_KEK>                 # current encrypt key
LAUNCHOS_DATA_KEK_VERSION=2                 # was 1
LAUNCHOS_DATA_KEK_PRIOR={"1":"<OLD_KEK>"}   # JSON string
LAUNCHOS_DATA_ENCRYPTION=on
```

Deploy / update env. New writes become `enc:v2.…`. Old `enc:v1.…` still decrypt via prior. Confirm health: `"encryptionKeyVersion":2`.

### Step C — Re-encrypt existing rows to the new version

```bash
cd apps/startup-studio
# Ensure shell/env has NEW KEK, VERSION=2, and PRIOR with v1
npm run db:reencrypt-key-version -- --dry-run
npm run db:reencrypt-key-version
```

Script upgrades **artifact / fact / user** envelopes whose version is **&lt; current**. Re-run until `upgraded` is 0 (or only skips remain).

**Coverage caveat:** waitlist, workspace events, uploads, and research jobs are **not** in this script yet. After a KEK bump, either extend the script or re-encrypt those columns with the same decrypt→encrypt pattern until they show `enc:v{current}`.

### Step D — Retire the old version

1. Confirm no (or acceptable zero) `enc:v1.` rows remain for **all** encrypted columns (not only the three tables above).
2. Remove `1` from `LAUNCHOS_DATA_KEK_PRIOR` (or clear the var).
3. Redeploy.
4. Optionally disable old Secret Manager versions (keep a break-glass backup offline).

**Do not** delete the old KEK from SM until step D is done — otherwise v1 ciphertext becomes unreadable.

### Emergency / compromised KEK

Follow Steps A–D immediately. Keep the compromised version in `PRIOR` only until re-encrypt finishes, then remove it from PRIOR and disable that SM version. If the leak may include the blind-index key or email material, also run §8.
---

## 8. Rotate the blind-index key (rare)

Changing `LAUNCHOS_DATA_BLIND_INDEX_KEY` changes every `emailHash`. Login breaks until hashes are rewritten.

1. Add new blind-index secret version.
2. Maintenance window or dual-hash period (not automated in MVP).
3. Recompute `users.emailHash` / `waitlist.emailHash` with the new HMAC for every row (extend backfill or a one-off script).
4. Point env at the new key; remove the old.

Prefer **not** rotating blind-index on the same cadence as the KEK.

---

## 9. npm scripts

| Script | Purpose |
| --- | --- |
| `npm run db:migrate` | Apply Prisma migrations (loads `.env*`) |
| `npm run db:backfill-encryption` | Encrypt legacy plaintext → envelopes |
| `npm run db:backfill-encryption -- --dry-run` | Count only |
| `npm run db:backfill-encryption -- --table=users` | Single table |
| `npm run db:reencrypt-key-version` | Rewrite envelopes to current KEK version |
| `npm run db:seed` | Demo user/waitlist (respects encryption if on) |

---

## 10. Incident notes

| Symptom | Likely cause |
| --- | --- |
| `DATABASE_URL or DIRECT_URL required` | Env files not loaded — use `npm run db:*` wrappers, not bare `tsx` |
| `LAUNCHOS_DATA_KEK is required` | Encryption on but KEK missing in local env |
| Decrypt / 500 after backfill | App KEK ≠ backfill KEK, or wrong `KEK_PRIOR` after rotation |
| Login fails after migrate | Sessions wiped (`tokenHash` cutover) — sign in again; check `emailHash` / blind key |
| Health `encryption: off` | `LAUNCHOS_DATA_ENCRYPTION` not set `on` on that service |
| Health `dbMode: memory` | Fix `STARTUP_STUDIO_DB_MODE=prisma` before relying on encryption |

---

## 11. Checklist — rotation day

- [ ] New KEK generated and stored as new SM version  
- [ ] Old KEK copied into `LAUNCHOS_DATA_KEK_PRIOR` **before** swapping current KEK  
- [ ] `LAUNCHOS_DATA_KEK_VERSION` incremented  
- [ ] Cloud Run updated; health shows new `encryptionKeyVersion`  
- [ ] Smoke: login + open a stage with artifacts  
- [ ] `db:reencrypt-key-version` dry-run then apply  
- [ ] Spot-check DB for `enc:v{new}.` on artifacts, facts, users  
- [ ] Confirm waitlist / events / uploads / research jobs also on `enc:v{new}` (script gap — manual or extended job)  
- [ ] Remove old version from `KEK_PRIOR` only after re-encrypt complete for all encrypted columns  
- [ ] Disable old SM version; keep offline break-glass backup  

---

## 12. Known security gaps (ops-facing)

Full detail: [At-Rest-Encryption-Technical-Design.md §15](./At-Rest-Encryption-Technical-Design.md). Summary for operators:

| Gap | What to do now |
| --- | --- |
| App + KEK compromise = full decrypt | Protect Cloud Run SA; rotate KEK on incident |
| Encryption defaults **off** | Explicitly set `LAUNCHOS_DATA_ENCRYPTION=on` on every prisma env |
| Staying on `dual-read` after backfill | Set `LAUNCHOS_DATA_ENCRYPTION_POLICY=fail-closed` once backfill is clean |
| `path` / `referrer` on analytics events still plaintext | Accept for v1 or scrub in product |
| Blob object paths still show `tenantId/userId/filename` | Body is encrypted; path metadata is not — avoid sensitive filenames |
| Re-encrypt script incomplete | After KEK rotation, also re-backfill waitlist / events / uploads / research jobs (or extend the script) until all show `enc:v{new}` |
| No log redaction helper yet | Do not log artifact payloads, emails, or envelopes in route `console.*` |
| Staging ≠ prod keys | Never paste prod KEK into local `.env` used against shared staging if you also use a different prod key — and never the reverse |

**Healthy post-backfill state:** health reports `dbMode: prisma`, `encryption: on`, policy `fail-closed`; SQL spot-check shows `enc:v…` only; login works with the same KEK used for backfill.
