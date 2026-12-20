# Open-Source Remediation Plan

**Status:** Not ready to publish  
**Last updated:** 2026-12-20  
**Goal:** Make a safe public release without leaking credentials, PII, customer content, or proprietary infra.

**Publish scope decision (T15 — Done):** **Option C — complete monorepo**, including **gentic-studio** and all other apps/packages in this tree.

**T24 — Done (2026-12-19):** Pre-publish gate signed off on the OSS
clone. Owner waived remaining historical `.env*` blobs after rotation.
**T26 — Done (2026-12-20):** Owner marked T26 Done. Decision
remains post-publish: code changes required to migrate prod to
use admin logins. Do **not** push unrewritten private history.
(**T14**, **T15**, **T16**, **T17**, **T19**, **T21**, **T24**,
and **T26** are Done.)

**Publish history decision (T21 — Done):** **Include commit history** — rewrite with `git filter-repo` (purge secret/PII blobs per [§3.4](#34-history-rewrite-inventory-known-secrets--pii--sensitive-paths)), then publish the rewritten history to a new remote. Fresh history-free extract is not the chosen path.

---

## Task tracker

Master checklist. Use **Status** as you execute (`Todo` → `In progress` → `Done`). Detail for each item is in the phases below.

| ID | Task | Recommended remediation | Final outcome | Status |
|---|---|---|---|---|
| T01 | Rotate Supabase / Postgres credentials | Rotate DB passwords for every project that appeared in Dockerfiles or historical `.env*`; rotate service-role keys; re-check RLS | Old passwords/keys revoked; apps use new secrets from env/secret manager only | Done |
| T02 | Rotate Upstash Redis credentials | Rotate token for `divine-robin-25580` (and any other Upstash keys in history); update local env | Hardcoded/historical Redis tokens unusable | Done |
| T03 | Rotate AI provider keys | Rotate OpenAI, Anthropic, Gemini/Google API keys; disable long-lived browser-exposed Gemini keys | Provider keys rotated; no long-lived key in client bundles | Done |
| T04 | Rotate Stripe / OAuth / NEXTAUTH secrets | Rotate Stripe secret + webhook secret; Google/GitHub OAuth secrets; `NEXTAUTH_SECRET` | Payment and login secrets rotated; webhooks reconfigured | Done |
| T05 | Rotate SaaS / CRM / telephony keys | Rotate Twilio, Exotel, HubSpot, Lemlist, MailerLite, SendGrid, Resend, Calendly, Cal.com, Salesforce, Zoho, Firecrawl, Trigger.dev, LangSmith, Hume, SerpAPI, Loggly | All third-party integrations use new credentials | Done |
| T06 | Rotate internal service tokens | Rotate `PLATFORM_PROVISION_SECRET`, `STUDIO_SERVICE_TOKEN`, Askable/WM/agent-mem tokens, JWT signing secrets; invalidate sessions | Service-to-service auth uses new secrets; old tokens rejected | Done |
| T07 | Remove DB password from Dockerfiles | Delete `DATABASE_URL=${…:-postgres://…password…}` defaults in knowledge-source and dashboard Dockerfiles; require ARG/runtime env | Dockerfiles contain no credentials; builds fail closed without secrets | Done |
| T08 | Remove hardcoded Upstash client | Change `packages/lib/src/redis/index.js` to read URL/token from env and throw if missing | No Redis credentials in source | Done |
| T09 | Remove Supabase URL/JWT code fallbacks | Require env in `apps/knowledge-source/src/lib/supabase.ts`; no production string defaults | Supabase client cannot start without explicit env | Done |
| T10 | Fail closed on missing JWT secret | Remove `'change-me-in-production'` from askable JWT helpers; throw outside tests | Forged JWTs impossible when env is unset | Done |
| T11 | Stop copying `.env.production` into images | Remove `COPY …/.env.production` from askable/KS Dockerfiles; inject secrets at runtime; fix `.dockerignore` | Images never bake full env files | Done |
| T12 | Stop shipping Gemini keys via `NEXT_PUBLIC_` | Mint ephemeral tokens from a server route; update Live hooks / widget bundles; drop public long-lived key | Browser never receives a durable provider API key | Done |
| T13 | Tighten ignore rules | Extend `.gitignore` / `.dockerignore` for keys, certs, service accounts, dumps, test reports, `.trigger/` | Accidental commits/builds of secrets and junk blocked | Done |
| T14 | Decide PII dump / GDPR-DPDP response | Legal review of historical `gentic_data.sql`; document notify decision; purge dumps from git history via `filter-repo` (required — T21 keeps rewritten history) | Documented legal decision; dumps absent from any public history | Done |
| T15 | Choose publish scope | **Chosen: complete monorepo (incl. gentic-studio)** — scrub customer/infra secrets; publish with rewritten commit history (T21) | Written scope decision; full tree intended for public after scrub | Done |
| T16 | Replace proprietary license | Pick MIT or Apache-2.0; replace `LICENSE`/`COPYRIGHT`; set `package.json` `license`; add `NOTICE` | Public repo is legally open-source | Done |
| T17 | Resolve commercial dependencies | Remove `@mui/x-data-grid-generator` (pulls Pro/Premium); drop Pro theme type imports; replace `randomId` helpers; `@cursor/sdk` optional; keep RNNoise LICENSE | Public consumers are not forced into unlicensed commercial deps | Done |
| T18 | Scrub starter for local-first OSS | Local DB default; optional hosted platform; env-driven demo creds; sanitize remotes/brand/personal paths | Fresh clone runs without production Gentic credentials | Done |
| T19 | Strip private / customer / infra content | Execute [§2.3 decisions](#23-t19-exclude-inventory-private--customer--infra): exclude `.cursor`/PRD/prompts/auth PDF/binaries/historical dumps; keep customers/rlse/internal/artifacts/infra; redact emails/GCP/DB/ILB + customer e2e via env | Public tree matches recorded keep/exclude/redact decisions; no live secrets/IDs | Done |
| T20 | Ship complete `.env.example` files | Placeholders/empty values only for every public app; document required vars | Contributors know every required secret name without seeing real values | Done |
| T21 | Create public repository (keep history) | **Chosen: include commit history** — `git filter-repo` purge/rewrite per [§3.4 inventory table](#34-history-rewrite-inventory-known-secrets--pii--sensitive-paths); new remote; never push unrewritten history | Public remote retains rewritten history with zero known secret blobs | Done |
| T22 | Add contributor docs | Public README quickstart, CONTRIBUTING, CODE_OF_CONDUCT, SECURITY.md, issue/PR templates | External contributors can onboard and report vulns safely | Done |
| T23 | Add CI with secret scanning | PR CI: typecheck + unit tests (`.github/workflows/ci.yml`); gitleaks + trufflehog (`.github/workflows/secret-scan.yml`); fork-safe (no prod secrets on `pull_request`) | Secrets and broken builds caught before merge | Done |
| T24 | Run pre-publish gate | gitleaks + trufflehog + pattern greps; blank-machine clone/install/test; manual file-list review | Gate signed off with owner waiver for remaining historical `.env*` after rotation | Done |
| T25 | Post-publish hygiene | Keep scanners in CI; prefer ephemeral tokens; rotate high-value keys periodically | Ongoing safe open-source maintenance | Todo |
| T26 | Audit public exposure of dev/internal pages & APIs | **Post-publish.** Code changes required to migrate prod to use admin logins. Inventory `/internal`, `/dev`, playground, debug, perf-admin, demo, and unauthenticated API routes; require admin login or disable in prod | Owner marked Done 2026-12-20; post-publish admin-login migration recorded | Done |

---

## Success criteria (publish gate)

Publish only when **all** of the following are true:

1. Every credential listed in [Phase 0](#phase-0--containment-do-immediately) has been rotated and old values revoked.
2. No hardcoded secrets, secret fallbacks, or `COPY .env*` remain in the code that will be published.
3. Public tree is a **fresh git history** (or history rewritten *and* credentials rotated anyway).
4. `gitleaks` and `trufflehog` pass on the public tree and its full
   history. **T24 waiver (2026-12-19):** remaining historical `.env*`
   blobs on the OSS clone are accepted after rotation; scanners still
   report those blobs.
5. Clean clone on a blank machine: install → migrate/seed (local) → unit tests → app boots.
6. License, README, CONTRIBUTING, and SECURITY docs are OSS-ready; no proprietary “all rights reserved” notice on the public repo.
7. No customer brand assets, production PII, or live GCP/k8s inventory in the public tree.
8. Dev/internal pages and privileged APIs are not anonymously
   reachable on production (see [T26](#task-tracker) /
   [§0.6](#06-verify-devinternal-surfaces-are-not-public)).
   **T26 decision (2026-12-20):** post-publish; code changes
   required to migrate prod to use admin logins.

---

## Phase 0 — Containment (do immediately)

These items are live risk today, independent of open-sourcing.

### 0.1 Rotate and revoke credentials

Treat every value that ever appeared in git history or hardcoded source as **compromised**.

| Category | Examples found | Action |
|---|---|---|
| Supabase / Postgres | Pooler password in Dockerfiles; passwords in historical `.env*` for multiple projects | Rotate DB passwords; rotate service-role keys; review RLS |
| Upstash Redis | Hardcoded token in `packages/lib/src/redis/index.js` | Rotate token; flush if abuse possible |
| AI providers | OpenAI, Anthropic, Gemini / Google API keys (incl. `NEXT_PUBLIC_` Gemini) | Rotate; restrict key scopes; disable browser-exposed long-lived keys |
| Payments | Stripe secret + webhook secret | Rotate; update webhook endpoints |
| OAuth | Google client secret, GitHub `GITHUB_SECRET`, `NEXTAUTH_SECRET` | Rotate secrets; re-consent apps if needed |
| Comms / CRM | Twilio, Exotel, HubSpot, Lemlist, MailerLite, SendGrid, Resend | Rotate API keys and webhook secrets |
| Other SaaS | Calendly, Cal.com, Salesforce, Zoho, Firecrawl, Trigger.dev, LangSmith, Hume, SerpAPI, Loggly | Rotate |
| Internal tokens | `PLATFORM_PROVISION_SECRET`, `STUDIO_SERVICE_TOKEN`, `ASKABLE_INTERNAL_SERVICE_TOKEN`, WM / agent-mem tokens, etc. | Rotate all service-to-service secrets |
| JWT / session | Historical `NEXTAUTH_SECRET`, session tokens in test artifacts | Rotate signing secrets; invalidate sessions |

After rotation, update only **local ignored** `.env*` / secret managers — never commit values.

### 0.2 Remove hardcoded secrets from current tree

| File | Issue | Fix |
|---|---|---|
| `Dockerfile-knowledge-source` | ~~`DATABASE_URL` default embeds live DB password~~ | **Done** — `ENV DATABASE_URL=${DATABASE_URL}` only (pass via `--build-arg` / Cloud Run) |
| `apps/knowledge-source/Dockerfile` | Same | **Done** |
| `apps/dashboard/Dockerfile` | Same | **Done** |
| `packages/lib/src/redis/index.js` | ~~Hardcoded Upstash URL + token~~ | **Done** — reads `UPSTASH_REDIS_*` / `KV_REST_API_*`; throws if unset |
| `apps/knowledge-source/src/lib/supabase.ts` | ~~Hardcoded Supabase URL + JWT fallback~~ | **Done** — requires `SUPABASE_URL` + service key env; no string defaults |
| `apps/askable/src/lib/jwt.ts` / `jwt.js` | ~~Fallback `'change-me-in-production'`~~ | **Done** — throws if `JWT_SECRET` / `WEBSOCKET_JWT_SECRET` unset |
| `Dockerfile-askable-app` | ~~`COPY …/.env.production`~~ | **Done** — removed; secrets via runtime env |
| `Dockerfile-ks.gentic.in` | Same | **Done** — removed; `.dockerignore` blocks `.env*` |

### 0.3 Stop browser-exposed API keys — **Done (T12)**

`NEXT_PUBLIC_GOOGLE_GENERATIVE_AI_API_KEY` was read by client hooks, and the widget-session routes could hand the long-lived server key to the browser as a fallback. Both paths are removed.

**What changed:**

1. **Shared minting** — `packages/lib/src/gemini/ephemeral-token.ts` (`createGeminiEphemeralToken`): single-use, short-lived tokens via `authTokens:create`; optional model + system-prompt constraints. No API-key fallback (returns `config` / `upstream` failure).
2. **Server routes** — `POST /api/gemini/live-token` in `askable`, `onboarding-agent`, `onboard-voice-agent` (each a 3-line re-export of `createGeminiLiveTokenHandler` from `packages/lib/src/gemini/live-token-route.ts`): same-origin (or `GEMINI_LIVE_TOKEN_ALLOWED_ORIGINS`) only, per-IP rate limit, `Cache-Control: no-store`, `503` on failure.
3. **Hooks** — all 9 Live hooks (askable ×5, `packages/lib` ×2, onboarding-agent ×2) no longer read `process.env.NEXT_PUBLIC_*`. They use a host-provided token (widgets) or `fetchGeminiLiveToken()`, and build the client with `buildLiveGenAIOptions()` (selects `v1alpha` for `auth_tokens/…`).
4. **No fallback** — `widget-session` and `widget-session/v1` return `503` instead of `token: apiKey` when a token cannot be minted. `GCP_PROJECT_ID` is now required wherever they run.
5. **Guard** — `scripts/check-no-public-secrets.mjs` (CI) fails on provider keys / secret-looking `NEXT_PUBLIC_*` names; Supabase anon/publishable keys and the Loggly / experiment ingest tokens are explicitly allow-listed as public by design.
6. **Docs / config** — `.env.example` files list `GCP_PROJECT_ID` and `GEMINI_LIVE_TOKEN_ALLOWED_ORIGINS`; `apps/askable/SECURITY.md` updated.

**Follow-ups (not blocking publish):**

- ~~Committed widget bundles still referenced `process.env.NEXT_PUBLIC_GOOGLE_GENERATIVE_AI_API_KEY`~~ — **Done:** `askable.js` and `askable-native.js` were rebuilt (`npm run widget-build:askable` / `widget-build:askable-native`, SRI hashes regenerated); `askable-live.js` and `widget.js` never contained it. The `apps/askable/public` exclusion was removed from the guard, so bundles are now scanned. Redeploy askable so the new bundles (and SRI hashes) are served.
- ~~After deploy, verify the live widget and `/chat` pages work with ephemeral tokens (`v1alpha`), then revoke the old public Gemini key~~ — **Done (T03)**.

### 0.4 Working-tree hygiene — **Done (T13)**

- Do not zip, rsync, or Docker-build from a dirty tree that includes local `.env*` for any “public” artifact.
- Root `.dockerignore` ignores all `.env*` (with `!.env.example` exceptions), secrets/certs, dumps, test reports, and `.trigger/`; deduped agent-config noise.
- Root `.gitignore` covers: `.env*`, `*.pem`, `*.key`, `*.p12`, `*.pfx`, `id_rsa*`, `service-account*.json`, `credentials*.json`, `.trigger/`, `test-results/`, `playwright-report*/`, `.nyc_output/`, plus `gentic_data.sql` / `gentic_prod.sql` dumps.
- Note: already-tracked test-report paths remain in git history until a later Phase 2/3 scrub; ignore rules block new adds.

### 0.5 PII / dump awareness — **Done (T14)**

Historical dumps (removed from the working tree; still present in git history — added `dec99e8`, deleted from tree `9f63a93`):

- `apps/askable/gentic_data.sql` (~11MB) — **data**: auth users/sessions/tokens, `User` / `Customers` / `Waitlist`, OAuth tokens, CRM `ask-cd-*` leads, etc.
- `apps/askable/gentic_prod.sql` (~64KB) — **schema-only** DDL (no row PII).

Ignore rules already block re-adding (`**/gentic_data.sql`, `**/gentic_prod.sql`).

**Decision recorded: no notification required**

- Outcome: **No GDPR / DPDP notification required**.
- Rationale: **No evidence of a leak** — dumps existed only in this private repository history; not in the current working tree; no known public exposure or third-party disclosure.

**Remediation (T14 — Done):** Legal decision recorded; dumps ignored on disk; history purge handled via **T21** / §3.4 rewrite before any public push. Full path list + command: [§3.4](#34-history-rewrite-inventory-known-secrets--pii--sensitive-paths) (dumps are two rows among many).

```bash
# Minimal T14-only purge (dumps). Prefer the full §3.4 command for OSS publish.
brew install git-filter-repo   # once
git filter-repo --invert-paths \
  --path apps/askable/gentic_data.sql \
  --path apps/askable/gentic_prod.sql \
  --force
git log --all --oneline -- apps/askable/gentic_data.sql apps/askable/gentic_prod.sql  # expect empty
```

Also: never include these files in starter publish scripts, zips, rsync, or Docker build contexts. Treat credentials/session tokens inside `gentic_data.sql` as burned if history was ever shared outside the trusted team.

**T14 checklist:**

1. [x] Confirm dumps ignored / not on disk for publish paths
2. [x] Document legal decision (**no notification required** — no evidence of a leak)
3. [x] Purge dumps from git history (`git filter-repo` / T21 §3.4) — required because T21 keeps rewritten commit history
4. [x] Verify history clean (`git log --all -- …/gentic_*.sql` empty) before any public remote

### 0.6 Verify dev/internal surfaces are not public

Unauthenticated “internal”, “dev”, playground, debug, or admin routes on production hosts can leak data or burn paid APIs (Gemini, telephony, CRM, email) even if secrets are rotated.

**Inventory (code + live hosts):**

- Routes / pages under `/internal`, `/dev`, `/debug`, `/playground`, `/demo`, `/perf`, company-dashboard, and similar
- API handlers gated only by `NODE_ENV !== 'production'`, weak shared tokens, or missing auth
- Client-callable endpoints that proxy AI / Exotel / Twilio / HubSpot / email with no user session
- Middleware / edge config that accidentally allows these paths in prod

**Remediation:**

1. Require strong auth (session, SSO, or short-lived service token) for every privileged route.
2. Disable or 404 internal/dev pages in production builds (`NODE_ENV` / feature flags).
3. Rate-limit and monitor expensive proxied APIs; alert on anonymous spikes.
4. Retest from an unauthenticated browser / `curl` against production URLs after fixes.

**T26 decision (2026-12-20):** Post-publish step. Code changes
required to migrate prod to use admin logins.

**T26 steps** (owner marked T26 Done on 2026-12-20):

| Step | Action | Done when | Decision |
|---|---|---|---|
| 1 | Freeze the host list: `www.gentic.in`, `askable.gentic.in`, `launchos.gentic.in`, dashboard, knowledge-source, workflow-manager, and any other live `*.gentic.in` / Cloud Run URLs | Every production host that serves this monorepo is listed; localhost is out of scope | Post-publish. Code changes required to migrate prod to use admin logins |
| 2 | Inventory code: pages under `/internal`, `/dev`, `/debug`, `/playground`, `/demo`, `/perf`, company-dashboard; APIs with weak/`NODE_ENV`/missing auth; client-callable AI / Exotel / Twilio / HubSpot / email proxies; middleware that can leave those paths open in prod | A complete page + API inventory exists. Starting points: Askable `/internal/company-dashboard`, `/dev/*`, `/playground/*`, `/askable/playground`, `/demo/*`, `/api/internal/*`, `/api/dev/*`, `/api/playground/*`, `/api/perf/*`; dashboard `/playground`, `/ai-agent/demo`, `/website-agent/demo`, `/api/gentic/admin/playground/*`; WM `/api/v1/internal/*` | Post-publish. Code changes required to migrate prod to use admin logins |
| 3 | Classify each surface: host, path, public vs privileged, current auth, and whether an anonymous caller can read data, mutate data, or spend paid APIs | Every inventoried surface has a public/privileged decision and a spend/mutate note | Post-publish. Code changes required to migrate prod to use admin logins |
| 4 | Crawl production unauthenticated: logged-out browser and `curl` with no cookies and no service token, including matching APIs | Each privileged URL is probed; public marketing pages may stay open | Post-publish. Code changes required to migrate prod to use admin logins |
| 5 | Remediate every fail: migrate privileged prod surfaces to admin logins, prod 404/disable for internal/dev pages, rate-limit expensive proxies, then deploy | Privileged prod surfaces require admin login | Post-publish. Code changes required to migrate prod to use admin logins |
| 6 | Retest production with the same unauthenticated crawl | Privileged paths return `401` / `403` / `404`; no anonymous API spend path remains | Post-publish. Code changes required to migrate prod to use admin logins |
| 7 | Sign off: check the Phase 5 T26 box and mark T26 Done | T26 is Done after the admin-login migration | Post-publish. Code changes required to migrate prod to use admin logins |

**Phase 0 exit:** all listed secrets rotated; hardcoded fallbacks removed on `main`; secret scan of `HEAD` clean for known patterns; no unauthenticated privileged/dev surface confirmed on production.

---

## Phase 1 — Decide scope and licensing

### 1.1 Publish scope decision — **Done (T15)**

| Option | Recommendation |
|---|---|
| A. Starter + mvp-app-template only (new repo) | Lowest risk; `publish-gentic-starter-template.sh` already exists. |
| B. Shared UI/themes packages too | Only after removing MUI X Pro/Premium/generator and scrubbing brand-specific CMS. |
| **C. Full monorepo** | **Chosen.** Includes Askable, dashboard, studios, agents, shared packages, and **gentic-studio**. Highest scrub / history / license burden. |

**Decision:** Publish the **complete monorepo**, including **gentic-studio** (`@cursor/sdk` remains an optional integration — see §1.3).

**Implications (accepted):**

1. All apps in `apps/*` and shared `packages/*` are in scope for public release after scrub — not starter-only.
2. **T17:** remove MUI X generator/Pro from the tree (or document consumer license); keep Cursor SDK optional + documented. (**Done**)
3. **T19:** strip customer demos, screenshots, `internal/`, `rlse/`, k8s/GCP inventory, real infra IDs — apps stay, sensitive content does not. (**Done**)
4. **T14 / T21:** must `filter-repo` rewrite (keep history; purge SQL dumps + historical secrets); never push current history raw. (**Done**)
5. **T20:** `.env.example` for every runnable app in the monorepo. (**Done**)

### 1.2 License — **Done (T16)**

**Chosen: MIT.** Applied at the repository root:

1. Replaced `LICENSE` with the MIT License.
2. Rewrote `COPYRIGHT` to point at MIT + `NOTICE`.
3. Set `"license": "MIT"` on the root `package.json`.
4. Added `NOTICE` for third-party attributions (RNNoise BSD-3, optional `@cursor/sdk`).
5. Updated the root README badge / License section.

Workspace `package.json` `license` fields and per-file proprietary headers were left unchanged.

### 1.3 Dependency license blockers

| Dependency | Issue | Action before public |
|---|---|---|
| `@mui/x-data-grid-generator` → Pro / Premium | Commercial (transitive) | **Remove** — see T17 remediation below. Do **not** leave “consumers need an MUI X license” as the default for full-monorepo OSS. |
| `@cursor/sdk` | Proprietary (Cursor) | **Optional integration only** (gentic-studio Cloud Agents). Document as optional; app must run without it. Do not treat as a required runtime dependency for OSS consumers. See `apps/gentic-studio/README.md`. |
| Vendored RNNoise | BSD-3 — OK if LICENSE kept | Ship source + NOTICE; do not commit `.o` / `.node` binaries |

#### T17 — MUI X Pro removal (**Done**)

No app used `DataGridPro` / Premium UI. Pro/Premium entered the lockfile only via `@mui/x-data-grid-generator`.

**Completed:**

1. Removed `@mui/x-data-grid-generator` from `packages/ui/package.json` and `packages/themes/package.json`.
2. Replaced Pro theme type imports with community `@mui/x-data-grid/themeAugmentation`; `datePickers.ts` uses community `PickerComponents` only.
3. Replaced generator `randomId` in `packages/ui/src/components/legacy/DataTable.js` with a local helper.
4. Pruned lockfile / `node_modules` — `@mui/x-data-grid-pro`, `@mui/x-data-grid-premium`, `@mui/x-license`, and generator are gone.
5. Kept community packages: `@mui/x-data-grid`, `@mui/x-charts`, `@mui/x-date-pickers`, `@mui/x-tree-view`.
6. `@cursor/sdk` documented as optional (`apps/gentic-studio/README.md`); RNNoise LICENSE already present.

#### `@cursor/sdk` — optional integration (documented)

- Used only by **gentic-studio** (`src/lib/cursor/client.ts`) for Cursor Cloud Agents.
- Runtime already treats the package as optional: dynamic import; missing SDK or `CURSOR_API_KEY` returns a soft error / dry-run path — Studio core does not require Cursor to boot.
- **OSS policy:** document that `@cursor/sdk` + `CURSOR_API_KEY` are **optional**. Contributors without a Cursor account skip Cloud Agent features; they do not need a Cursor license to use the rest of the monorepo.
- **If publishing full monorepo:** keep the dependency optional (peer/optionalDependency or clearly documented install), and ensure README states Cloud Agents are disabled until the SDK + API key are provided.
- **If publishing starter-only:** gentic-studio (and thus `@cursor/sdk`) stays out of the public extract — no further action.

### 1.4 What stays private / scrubbed (full-monorepo scope)

Apps (including gentic-studio) are **in** the public scope after scrub. Per-path **decisions** are in [§2.3](#23-t19-exclude-inventory-private--customer--infra). Summary of recorded decisions:

- **Exclude:** `.cursor`, `prd.csv`, `coding-prompt.md`, `startup-auth.pdf`, RNNoise binaries, historical `gentic_*.sql` / `.env*` (history)
- **Keep:** `internal/`, `rlse/`, customer demos/assets/SQL, artifacts, k8s, deploy/gke, `url-map-backup.yaml`, `knowledge.md` (document CMS/DB move)
- **Keep + redact (env):** customer e2e URLs, SEO/seed/`@gentic.*` emails, `/Users/…` paths, GCP project, `db.gentic.in`, ILB / Cloud Run / internal IPs

**Phase 1 exit:** written scope decision; license chosen; dependency policy agreed.

---

## Phase 2 — Code and content scrub (for the public extract)

Work on a **branch or extract tree**, not by force-pushing this remote publicly.

### 2.1 Secret-safe code patterns (checklist)

- [ ] No `ENV X=${X:-<real secret>}` in Dockerfiles
- [ ] No literal `sk-`, `sk_live`, `sk_test`, `AKIA`, `ghp_`, `AIza`, `AWPs`, `postgres://…:…@` with passwords in source
- [ ] No `process.env.FOO \|\| "<jwt or key>"` production fallbacks
- [ ] No `NEXT_PUBLIC_*` for server secrets or long-lived provider API keys
- [ ] No `COPY .env*` in Dockerfiles
- [ ] JWT / HMAC secrets: throw if unset outside test
- [ ] `.env.example` / `*.env.sample` only: empty values or obvious placeholders (`changeme`, `your-key-here`)

### 2.2 Starter-specific scrub — **Done (T18)**

- [x] Default to **local DB** mode (`STARTER_DB_MODE=memory`); hosted platform optional via env
- [x] Demo credentials env-driven (`resolveDemoUser*` / `STARTER_DEMO_PASSWORD`); defaults `demo@example.com` / `demo-password` in `.env.example`; login hint via `formatDemoLoginHint()`
- [x] Brand kept as Gentic (full-monorepo scope); package/publish author identity retained (Karthik Bacherao)
- [x] Publish script remote defaults to `git@github.com:ORG/REPO.git` (overridable via env)
- [x] `AGENTS.md` / Cloud Agents docs: in-app `.cursor` is optional; not a private machine symlink

### 2.3 T19 exclude inventory (private / customer / infra)

Canonical list for **T19** HEAD scrub. **Decision** is recorded below (keep / exclude / redact). Overlaps with T21 §3.4 for rows marked **exclude** (history purge) or **redact** (`replace-text` / env-driven values).

**Decision legend:** `exclude` = remove from public tree (+ history purge where applicable); `keep` = ship as-is (still scrub secrets elsewhere); `keep + redact (env)` = keep file, drive live values from env / placeholders; `keep + document` = keep for now, note follow-up migration.

| # | Path / pattern | Category | Why sensitive | Decision | Notes |
|---|---|---|---|---|---|
| 1 | `.cursor` | Personal | Symlink → `/Users/karthikabacherao/work/cursor` | **exclude** | Symlink only (folder contents not in git) |
| 2 | `internal/` | Private docs | Internal company-dashboard notes | **keep** | e.g. `internal/company-dashboard/` |
| 3 | `rlse/` | Private release | Internal release notes, notifications, design docs, prod perf baselines | **keep** | ~85 tracked files; still redact emails per #23 |
| 4 | `prd.csv` | Private product | Internal PRD export | **exclude** | |
| 5 | `coding-prompt.md` | Private | Internal coding prompts | **exclude** | |
| 6 | `startup-auth.pdf` | Private / auth | Auth design PDF | **exclude** | |
| 7 | `url-map-backup.yaml` | Infra | Production URL-map backup | **keep** | Redact live IDs via #25–#27 if present |
| 8 | `apps/askable/src/components/customers/` | Customer IP | Branded demo components | **keep** | Brands: anandam-world-city, buywow, fabindia, frido, happy-investor, muthoot-fincorp-one, skinq, supertails, travel-masterz, wonderchef |
| 9 | `apps/askable/src/app/customer/` | Customer IP | Customer demo routes | **keep** | Includes `anandam-world-eleganza` + brands above |
| 10 | `apps/askable/public/*-homepage.png` | Customer assets | Customer homepage screenshots | **keep** | 10 PNGs matching brand list |
| 11 | `apps/askable/scripts/skinq-ws-agent.sql` | Customer SQL | SkinQ agent seed/demo SQL | **keep** | |
| 11 | `apps/askable/scripts/generate-demo-customer-agents-sql.js` | Customer tooling | Generates customer demo SQL | **keep** | |
| 12 | `apps/askable/e2e/regression/critical/customer-deployments.config.ts` | Customer / prod URLs | Live customer site URLs for regression | **keep + redact (env)** | Load URLs / siteIds from env; no hardcoded prod customer URLs |
| 13 | `apps/askable/e2e/regression/critical/customer-deployment-regression.spec.ts` | Customer e2e | Hits real customer deployments | **keep + redact (env)** | Same env-driven config as #12 |
| 14 | `apps/askable/src/lib/demo/customerDemoConfig.ts` | Customer config | Customer demo wiring | **keep** | |
| 15 | `apps/askable/src/app/chat/knowledge.md` | Third-party content | Podcast / scraped text | **replace with URL** | Pointer only: `https://www.gentic.in/api/retrieve-knowledge-base?id=contraminds` |
| 15 | `apps/onboarding-agent/src/app/chat/knowledge.md` | Third-party content | Same pattern | **replace with URL** | Same retrieve URL + id |
| 15 | `apps/onboard-voice-agent/src/app/chat/knowledge.md` | Third-party content | Same pattern | **replace with URL** | Same retrieve URL + id |
| 16 | `apps/askable/test-results/` | Artifacts | Playwright runs, screenshots, videos, benchmarks | **keep** | |
| 16 | `apps/askable/scripts/test-results/` | Artifacts | Perf runs (incl. `env.json`) | **keep** | Scrub any secrets inside artifacts if present |
| 16 | `apps/askable/playwright-report/` | Artifacts | Traces / reports | **keep** | |
| 16 | `apps/askable/playwright-report-*/` | Artifacts | Variant reports (`current`, `model-benchmark`, `staging-31`, …) | **keep** | |
| 16 | `apps/askable/.nyc_output/` | Artifacts | Coverage dumps | **keep** | |
| 16 | `apps/askable/perf-run.log` | Artifacts | Perf logs | **keep** | |
| 16 | `apps/dashboard/test-results/` | Artifacts | Dashboard e2e leftovers | **keep** | |
| 16 | `apps/dashboard/playwright-report/` | Artifacts | Dashboard report | **keep** | |
| 17 | `apps/askable/src/lib/native/rnnoise/build/` | Binaries | Compiled `.node` binaries | **exclude** | Keep RNNoise **source** + `LICENSE` |
| 17 | `apps/askable/src/lib/native/rnnoise/vendor/rnnoise/src/*.o` | Binaries | Object files | **exclude** | |
| 18 | `apps/agent-runtime/k8s/` | Infra map | GKE autopilot manifests / ILB / namespaces | **keep** | Apply #25–#27 env redaction for live IDs |
| 18 | `apps/knowledge-source/k8s/` | Infra map | Firecrawl internal LB | **keep** | Same |
| 18 | `apps/workflow-manager/k8s/` | Infra map | WM cron/deploy manifests | **keep** | Same |
| 19 | `apps/askable/docs/**/k8s/**` | Infra docs | GKE runtime options / config | **keep** | Same |
| 20 | `scripts/deploy/` | Infra | Cloud Run / GCP deploy scripts | **keep** | Same; `askable-cloud-run.sh`, `cloud-run.sh`, `gcdep.sh`, studio scripts |
| 21 | `scripts/gke/` | Infra | ILB / KEDA install-delete scripts | **keep** | Same (`scripts/*` keep) |
| 22 | `packages/lib/src/utils/seoMetaData.js` | PII / contacts | May hardcode employee / personal emails | **keep + redact** | Replace hardcoded contacts with env / placeholders |
| 23 | Seed / notification / CMS files with real `@gentic.*` or personal emails | PII | Personal or internal contacts | **keep + redact (env)** | Prefer env or `demo@example.com`; includes `rlse/**/notifications/**`, seeds, studio prompts |
| 24 | Absolute `/Users/<name>/…` paths in committed files | Personal | Machine-local paths | **keep + redact (env)** | Besides excluding `.cursor` (#1) |
| 25 | String: GCP project `gentic-451209` | Infra ID | Live GCP project | **keep + redact (env)** | e.g. `GCP_PROJECT_ID` / placeholder in k8s, Dockerfiles, deploy/gke, READMEs |
| 26 | String: host `db.gentic.in` | Infra ID | Internal DB host | **keep + redact (env)** | e.g. via `DATABASE_URL` / host env |
| 27 | String: internal IPs / ILB names / Cloud Run service names | Infra ID | Live network inventory | **keep + redact (env)** | Across k8s + `scripts/gke` + deploy |
| 28 | Historical `gentic_data.sql` / `gentic_prod.sql` (and historical `.env*`) | Secrets / PII | Not in HEAD; still in history | **exclude** | History purge via T21 §3.4 (`filter-repo`) |

**Also keep (unchanged):** generic industry marketing under `apps/askable/src/components/industries/**`; app source for Askable/dashboard/studios; `.env.example` / `*.env.sample`; RNNoise source + LICENSE; Prisma migrations (schema).

**Follow-up doc (decision #15):** Checked-in `knowledge.md` files are URL pointers only. Runtime loads `https://www.gentic.in/api/retrieve-knowledge-base?id=contraminds`, which returns JSON or markdown. Transcript bodies stay out of git in `data/knowledge-bases/` (gitignored).

**Checklist (aligned to decisions):**

- [ ] `#1` Remove tracked `.cursor` symlink
- [ ] `#4–#6` Remove `prd.csv`, `coding-prompt.md`, `startup-auth.pdf`
- [ ] `#17` Remove RNNoise `.o` / `.node` binaries (keep source + LICENSE)
- [x] `#12–#13` Redact customer e2e URLs via env
- [x] `#15` Replace `knowledge.md` scrape bodies with retrieve URL + id
- [ ] `#22–#24` Redact SEO / seed / CMS emails and `/Users/…` paths (env or placeholders)
- [ ] `#25–#27` Redact GCP project, `db.gentic.in`, ILB / Cloud Run / internal IPs via env
- [ ] `#28` Ensure historical SQL dumps / `.env*` purged in filter-repo (T21)
- [ ] Confirm **keep** rows (`internal/`, `rlse/`, customers, artifacts, k8s, deploy/gke, url-map) ship only after redactions above

### 2.4 Env documentation — **Done (T20)**

Complete `.env.example` files (placeholders / empty values only) for runnable apps + shared DB package:

| Path | Notes |
|---|---|
| `apps/askable/.env.example` | Full Askable surface (DB, Supabase, AI, JWT, telephony, etc.) |
| `apps/dashboard/.env.example` | Dashboard + WM / Askable wiring |
| `apps/knowledge-source/.env.example` | Ingest / embeddings / Redis |
| `apps/onboarding-agent/.env.example` | Minimal Next + Gemini + DB |
| `apps/onboard-voice-agent/.env.example` | Same pattern as onboarding-agent |
| `apps/agent-runtime/.env.example` | Runtime / WS / integrations |
| `apps/agent-mem/.env.example` | Redis + LLM provider |
| `apps/workflow-manager/.env.example` | Also keeps `wm.development.env.sample` |
| `apps/startup-studio/.env.example` | Expanded; `env/*.env.sample` retained |
| `apps/gentic-studio/.env.example` | Includes optional `CURSOR_API_KEY` |
| `apps/gentic-starter/.env.example` | Memory-first + optional platform/DB |
| `packages/database/.env.example` | Shared Prisma migrate/seed |

**Phase 2 exit:** public file list reviewed; secret-pattern grep clean; starter boots locally without production credentials.

---

## Phase 3 — New repository (history strategy)

**Decision (T21 — Done):** **Include commit history.** Publish a rewritten clone (filter-repo), not a single-commit fresh extract. Inventory + rewrite approach recorded in §3.4.

### 3.1 Chosen path: rewrite history, then new remote

1. Clone or work from a disposable copy of this repo (rewrites are destructive to remotes/refs).
2. Use `git filter-repo` (or BFG) to **path-purge** and **content-rewrite** every row in [§3.4](#34-history-rewrite-inventory-known-secrets--pii--sensitive-paths) (T14 dumps + historical `.env*` + T19 private/customer/infra + test artifacts).
3. Force-rotate **all** Phase 0 credentials anyway (filter does not un-leak past clones or private mirrors).
4. Re-scan **full rewritten history** with gitleaks + trufflehog.
5. Create a **new** GitHub (or other) repo under the intended public org; push the rewritten history only.
6. Leave this Cloud Source / private remote unchanged and private; do not force-push unrewritten history to a public remote.

### 3.2 Alternative (not chosen): fresh history-free repo

1. Run / adapt `apps/gentic-starter/scripts/publish-gentic-starter-template.sh` (or equivalent extract).
2. `git init` in the extract; single initial commit.
3. Push only the fresh history to a new remote.

Kept as fallback if rewrite + rescan becomes impractical.

### 3.3 Identity / metadata

- Prefer org/noreply emails on public commits.
- Do not carry over remotes pointing at `source.developers.google.com` or personal Gmail in published docs.

### 3.4 History rewrite inventory (known secrets / PII / sensitive paths)

Canonical list for T21 `git filter-repo`. **Action:** `purge` = drop path from all history (`--invert-paths` / `--path-glob`); `replace-text` = rewrite blob contents (secrets/IDs in files that must remain); `scrub-HEAD` = also delete/redact on current tree before rewrite (T19). Keep `.env.example` / `*.env.sample` / `wm.development.env.sample` / `env/*.env.sample`.

| Path / pattern | Category | Why sensitive | Action | In HEAD? |
|---|---|---|---|---|
| `apps/askable/gentic_data.sql` | PII dump | Auth users/sessions/tokens, `User`/`Customers`/`Waitlist`, OAuth tokens, CRM leads (`ask-cd-*`) | purge | No (history only; added `dec99e8`, removed `9f63a93`) |
| `apps/askable/gentic_prod.sql` | Schema dump | Prod schema DDL (low PII; still must not ship with data dump) | purge | No (history only) |
| `apps/askable/.env` | Secrets | Live DB/API/OAuth/JWT/SaaS credentials | purge | No (history) |
| `apps/askable/.env.local` | Secrets | Local overrides with real keys | purge | No (history) |
| `apps/askable/.env.development` | Secrets | Dev credentials | purge | No (history) |
| `apps/askable/.env.development.local` | Secrets | Dev local credentials | purge | No (history) |
| `apps/askable/.env.production` | Secrets | Production env (also historically `COPY`’d into images) | purge | No (history) |
| `apps/askable/.env.staging` | Secrets | Staging credentials | purge | No (history) |
| `apps/askable/.env.test` | Secrets | Test credentials / tokens | purge | No (history) |
| `apps/askable/.integrations.env.test` | Secrets | Integration test secrets | purge | No (history) |
| `apps/knowledge-source/.env.production` | Secrets | KS production credentials | purge | No (history) |
| `apps/onboarding-agent/.env.local` | Secrets | Agent credentials | purge | No (history) |
| `apps/onboarding-agent/.env.development.local` | Secrets | Agent credentials | purge | No (history) |
| `apps/onboarding-agent/.env.production` | Secrets | Agent production credentials | purge | No (history) |
| `apps/onboard-voice-agent/.env.local` | Secrets | Voice-agent credentials | purge | No (history) |
| `apps/onboard-voice-agent/.env.development.local` | Secrets | Voice-agent credentials | purge | No (history) |
| `apps/onboard-voice-agent/.env.production` | Secrets | Voice-agent production credentials | purge | No (history) |
| `packages/database/.env` | Secrets | Shared Prisma DB URLs / passwords | purge | No (history) |
| `packages/database/.env.local` | Secrets | Local DB credentials | purge | No (history) |
| `packages/database/.env.development` | Secrets | Dev DB credentials | purge | No (history) |
| `packages/database/.env.staging` | Secrets | Staging DB credentials | purge | No (history) |
| `packages/database/.env.production` | Secrets | Production DB credentials | purge | No (history) |
| `packages/lib/.env.local` | Secrets | Lib-local secrets (Redis/etc.) | purge | No (history) |
| `apps/askable/test-results/` | Artifacts / possible tokens | Playwright runs, screenshots, videos, `audit.log`, model-benchmark JSON | purge (path-glob) | Yes (partially tracked) |
| `apps/askable/scripts/test-results/` | Artifacts / env leak | Perf runs incl. `env.json` | purge (path-glob) | Yes |
| `apps/askable/playwright-report/` | Artifacts | Traces/zips/screenshots (may embed session UI) | purge (path-glob) | Yes (partial) |
| `apps/askable/playwright-report-current/` | Artifacts | Same | purge (path-glob) | History / variants |
| `apps/askable/playwright-report-model-benchmark/` | Artifacts | Same | purge (path-glob) | Yes |
| `apps/askable/playwright-report-staging-31/` | Artifacts | Staging report | purge (path-glob) | Yes |
| `apps/askable/.nyc_output/` | Artifacts | Coverage dumps | purge (path-glob) | Yes |
| `apps/askable/perf-run.log` | Artifacts | Perf logs (may include URLs/ids) | purge | Yes |
| `apps/dashboard/test-results/` | Artifacts | Dashboard e2e leftovers | purge (path-glob) | Yes |
| `apps/dashboard/playwright-report/` | Artifacts | Dashboard report | purge (path-glob) | Yes |
| `apps/knowledge-source/.trigger/` | Build cache | Trigger.dev tmp builds / path leaks | purge (path-glob) | History (ignored now) |
| `.cursor` | Personal path | Symlink → `/Users/karthikabacherao/work/cursor` | purge | Yes (symlink) |
| `internal/` | Private docs | Internal company-dashboard notes | purge (path-glob) + scrub-HEAD | Yes |
| `rlse/` | Private release | Internal release notes, notifications, design docs, prod perf baselines | purge (path-glob) + scrub-HEAD | Yes |
| `prd.csv` | Private product | Internal PRD export | purge + scrub-HEAD | Yes |
| `coding-prompt.md` | Private | Internal coding prompts | purge + scrub-HEAD | Yes |
| `startup-auth.pdf` | Private / auth | Auth design PDF | purge + scrub-HEAD | Yes |
| `url-map-backup.yaml` | Infra | Production URL-map backup | purge + scrub-HEAD | Yes |
| `apps/askable/src/components/customers/` | Customer IP | Branded customer demo components | purge (path-glob) + scrub-HEAD | Yes |
| `apps/askable/src/app/customer/` | Customer IP | Customer demo routes | purge (path-glob) + scrub-HEAD | Yes |
| `apps/askable/public/*-homepage.png` | Customer assets | Customer homepage screenshots | purge (path-glob) + scrub-HEAD | Yes |
| `apps/askable/scripts/skinq-ws-agent.sql` | Customer / demo SQL | SkinQ agent SQL | purge + scrub-HEAD | Yes |
| `apps/askable/scripts/generate-demo-customer-agents-sql.js` | Customer tooling | Generates customer demo SQL | purge + scrub-HEAD | Yes |
| `apps/askable/src/app/chat/knowledge.md` | Third-party content | Podcast / scraped text | purge + scrub-HEAD | Yes |
| `apps/askable/src/lib/native/rnnoise/build/` | Binaries | Compiled `.node` binaries | purge (path-glob) + scrub-HEAD | Yes |
| `apps/askable/src/lib/native/rnnoise/vendor/rnnoise/src/*.o` | Binaries | Object files | purge (path-glob) + scrub-HEAD | Yes |
| `apps/agent-runtime/k8s/` | Infra map | GKE autopilot manifests / ILB / namespaces | review → purge or redact IDs | Yes |
| `apps/knowledge-source/k8s/` | Infra map | Firecrawl internal LB | review → purge or redact | Yes |
| `apps/workflow-manager/k8s/` | Infra map | WM cron/deploy manifests | review → purge or redact | Yes |
| `scripts/deploy/` | Infra | Cloud Run / GCP deploy scripts | review → redact project/region/service IDs | Yes |
| Historical blobs in `Dockerfile-knowledge-source`, `apps/knowledge-source/Dockerfile`, `apps/dashboard/Dockerfile` | Secrets in source | Past `DATABASE_URL=…password…` defaults | replace-text (old passwords) | HEAD fixed (T07) |
| Historical blobs in `packages/lib/src/redis/index.js` | Secrets in source | Hardcoded Upstash URL + token (`divine-robin-25580`) | replace-text (URL/token) | HEAD fixed (T08) |
| Historical blobs in `apps/knowledge-source/src/lib/supabase.ts` | Secrets in source | Hardcoded Supabase URL + JWT | replace-text | HEAD fixed (T09) |
| Historical blobs in `apps/askable/src/lib/jwt.ts` / `jwt.js` | Weak secret | `'change-me-in-production'` fallback (and any real JWT values if present) | replace-text | HEAD fixed (T10) |
| Any historical `NEXT_PUBLIC_GOOGLE_GENERATIVE_AI_API_KEY=…` / `AIza…` / `sk-…` / `sk_live_…` / `postgres://…:…@` | Secrets in source | Provider keys & DB URLs committed in code or configs | replace-text (gitleaks findings) | Ongoing (Phase 0 rotations Done for T01–T06; remaining replace-text via T19/T21) |
| Strings: GCP project `gentic-451209`, host `db.gentic.in`, internal IPs | Infra identifiers | Live infra map in docs/scripts/k8s | replace-text → placeholders | Present in tree (T19) |
| Employee / personal emails hardcoded in SEO/workflow docs | PII | Personal contact data | replace-text or purge file | Audit at T19 |

**Keep (do not purge):** `**/.env.example`, `**/env/*.env.sample`, `apps/workflow-manager/wm.development.env.sample`, Prisma `**/migrations/**/*.sql` (schema only), RNNoise **source** + `LICENSE` (not `.o`/`.node`).

**Suggested filter-repo shape** (expand from §3.4; run on a disposable clone):

```bash
# Path purge (explicit secret envs — do NOT glob `.env*` or `.env.example` is removed).
# Re-run inventory / gitleaks before final push.
git filter-repo --force \
  --path apps/askable/gentic_data.sql \
  --path apps/askable/gentic_prod.sql \
  --path apps/askable/.env \
  --path apps/askable/.env.local \
  --path apps/askable/.env.development \
  --path apps/askable/.env.development.local \
  --path apps/askable/.env.production \
  --path apps/askable/.env.staging \
  --path apps/askable/.env.test \
  --path apps/askable/.integrations.env.test \
  --path apps/knowledge-source/.env.production \
  --path apps/onboarding-agent/.env.local \
  --path apps/onboarding-agent/.env.development.local \
  --path apps/onboarding-agent/.env.production \
  --path apps/onboard-voice-agent/.env.local \
  --path apps/onboard-voice-agent/.env.development.local \
  --path apps/onboard-voice-agent/.env.production \
  --path packages/database/.env \
  --path packages/database/.env.local \
  --path packages/database/.env.development \
  --path packages/database/.env.staging \
  --path packages/database/.env.production \
  --path packages/lib/.env.local \
  --path-glob 'apps/askable/test-results/**' \
  --path-glob 'apps/askable/scripts/test-results/**' \
  --path-glob 'apps/askable/playwright-report*/**' \
  --path-glob 'apps/askable/.nyc_output/**' \
  --path apps/askable/perf-run.log \
  --path-glob 'apps/dashboard/test-results/**' \
  --path-glob 'apps/dashboard/playwright-report/**' \
  --path-glob 'apps/knowledge-source/.trigger/**' \
  --path .cursor \
  --path-glob 'internal/**' \
  --path-glob 'rlse/**' \
  --path prd.csv \
  --path coding-prompt.md \
  --path startup-auth.pdf \
  --path url-map-backup.yaml \
  --path-glob 'apps/askable/src/components/customers/**' \
  --path-glob 'apps/askable/src/app/customer/**' \
  --path-glob 'apps/askable/public/*-homepage.png' \
  --path apps/askable/scripts/skinq-ws-agent.sql \
  --path apps/askable/scripts/generate-demo-customer-agents-sql.js \
  --path apps/askable/src/app/chat/knowledge.md \
  --path-glob 'apps/askable/src/lib/native/rnnoise/build/**' \
  --path-glob 'apps/askable/src/lib/native/rnnoise/vendor/rnnoise/src/*.o' \
  --invert-paths

# Then --replace-text from a curated secrets/IDs file (Phase 0 values + gitleaks hits).
# git filter-repo --replace-text ../oss-replace-text.txt
```

After rewrite: verify dumps/envs gone (`git log --all -- …` empty); gitleaks + trufflehog clean on **full** history; only then push to the **new** public remote.

**Phase 3 exit:** public remote contains only intended files; rewritten history has zero known secret/PII/sensitive paths from §3.4.

---

## Phase 4 — Contributor and CI readiness

### 4.1 Docs to add in the public repo — **Done (T22)**

Added `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, root `SECURITY.md`,
`.github/ISSUE_TEMPLATE/*`, and `.github/pull_request_template.md`.
Root `README.md` now includes the local quickstart, env-copy steps,
and the note that production `*.gentic.in` services are out of scope.

| Doc | Purpose |
|---|---|
| `README.md` | What it is, prerequisites, local quickstart, architecture pointer |
| `CONTRIBUTING.md` | Branching, tests, PR expectations |
| `CODE_OF_CONDUCT.md` | Community norms |
| `SECURITY.md` | How to report vulnerabilities (project role email, not personal) |
| `LICENSE` + `NOTICE` | OSS terms + attributions |
| Issue / PR templates | Structured contributions |

### 4.2 CI (minimum) — **Done (T23)**

- [x] Typecheck + unit tests on PRs / `main` — `.github/workflows/ci.yml` (starter + `mvp-app-template` typecheck; starter / integrations / workflow-manager / lib-wm unit tests). Full-repo `turbo lint` still deferred (`/*later-lint` in root `package.json`).
- [x] **gitleaks** + **trufflehog** on every PR and on `main` — `.github/workflows/secret-scan.yml` (CLI gitleaks, no org license; PR/push scan new commits; `workflow_dispatch` can scan full history). Config: `.gitleaks.toml`, `.trufflehog-exclude`.
- [x] Fork-safe workflows: CI/secret-scan use `pull_request` + `permissions: contents: read` and no org secrets; Askable SEO + WM register jobs skip `repository.fork`; path-filtered unit-test workflows need no secrets.
- [ ] Optional: `license-checker` / similar for dependency license drift

### 4.3 README rewrite (public)

Must include:

- Prerequisites (Node version, local Postgres/Redis if required)
- Copy `.env.example` → `.env` and fill locally
- Install / migrate / seed / run commands
- Explicit note that production Gentic / Askable services are out of scope
- Link to SECURITY.md

**Phase 4 exit:** docs + CI merged on the public default branch before making the repo public.

---

## Phase 5 — Pre-publish gate (checklist) — **T24 Done**

Run on the **public extract** only:

```bash
# From a clean clone of the NEW repo
gitleaks detect --source . --verbose
trufflehog git file://. --only-verified=false

# Pattern greps (should return nothing sensitive)
rg -n "sk-[A-Za-z0-9]|sk_live_|sk_test_|AKIA[0-9A-Z]|ghp_|xox[baprs]-|AWPs|postgres://[^:]+:[^@]+@" \
  --glob '!**/node_modules/**' --glob '!**/.git/**'

rg -n "NEXT_PUBLIC_.*API_KEY|COPY .*\\.env|change-me-in-production" \
  --glob '!**/node_modules/**' --glob '!**/.git/**'
```

Manual review:

- [x] File list: HEAD has no live `.env` (only `.example` / `.sample`)
  and no SQL dumps. Historical `.env*` remain in OSS-clone history;
  owner waived those blobs on 2026-12-19 after rotation. Customer
  homepage PNGs stay per T19 keep.
- [x] Dockerfiles: no secret defaults, no env file copies
- [x] License is OSS; README is contributor-facing
- [x] Blank-machine: `npm install` → tests → app starts with local env
- [x] **T14:** Legal decision recorded (no notification / no evidence of a leak); dumps purged from history via `filter-repo` (T21 keeps rewritten history)
- [x] T26 (**post-publish**): owner marked Done 2026-12-20.
  Decision remains: migrate prod privileged surfaces to admin
  logins; unauthenticated crawl of `/internal`, `/dev`,
  playground, and privileged APIs returns 401/403/404

### T24 signoff (2026-12-19)

Scanned OSS clone `/Users/karthikabacherao/work/gentic-oss-work` at `588efcb5`.

- HEAD `gitleaks`: 55 findings, classified as tests, docs, demo UI,
  and widget bundles.
- Full-history `gitleaks`: 270 findings; 137 are historical `.env*`.
  Remaining history hits are HEAD placeholders plus rotated
  Redis/Supabase blobs, staging-perf session JWTs, and `jose`
  source-map false positives.
- `trufflehog --only-verified`: 3 live keys in historical
  `packages/database/.env.local` (Anthropic `…aegAA`, Deepgram
  `…3e1c9`, OpenAI `…R8Yrl`). Owner previously accepted remaining
  live/test keys; Resend keys were rotated.
- Pattern greps: remaining hits are false `sk-` substrings, Stripe
  placeholders, docs `ghp_`, and audio fixtures.
- Blank-machine clone installed, migrated, seeded, passed CI unit
  tests, and starter booted (`/api/health` 200).
- **Waiver:** ignore remaining historical `.env*` and close T24.
  Push this history only to a new public remote. T26 was marked
  Done on 2026-12-20 as a post-publish admin-login migration.
  Overall status stays **Not ready to publish**.

**Only then** (T24 signed) flip the GitHub repo to public (or open
PRs for external contributors).

---

## Phase 6 — After going public (ongoing)

1. Keep secret scanning in CI forever.
2. Prefer ephemeral tokens / short-lived credentials in all new features.
3. Never commit `.env*`; use secret managers for deploy.
4. Quarterly: rotate high-value keys (DB, OAuth, Stripe, provider AI keys).
5. If a secret is ever committed: rotate first, then purge history, then notify if required.
6. **T26 — Done (2026-12-20):** post-publish admin-login
   migration remains the recorded decision for prod privileged
   surfaces.

---

## Ownership and sequencing

| Phase | Owner (fill in) | Target | Depends on |
|---|---|---|---|
| 0 Containment | | Immediate | — |
| 1 Scope + license | | After Phase 0 start | Legal / product decision |
| 2 Scrub extract | | | Phase 1 |
| 3 New repo | | | Phase 2 |
| 4 Docs + CI | | | Phase 3 |
| 5 Gate + go public | | T24 Done 2026-12-19; T26 Done 2026-12-20 | Phase 4 |

---

## Appendix A — Known high-risk paths (reference)

**Canonical rewrite inventory:** [§3.4 History rewrite inventory](#34-history-rewrite-inventory-known-secrets--pii--sensitive-paths) (T21). Summary below; prefer §3.4 when executing filter-repo.

### Current tree (fix before any extract)

- `packages/lib/src/redis/index.js`
- `Dockerfile-knowledge-source`, `apps/knowledge-source/Dockerfile`, `apps/dashboard/Dockerfile`
- `apps/knowledge-source/src/lib/supabase.ts`
- `apps/askable/src/lib/jwt.ts`, `apps/askable/src/lib/jwt.js`
- `Dockerfile-askable-app`, `Dockerfile-ks.gentic.in`
- ~~Gemini Live hooks using `NEXT_PUBLIC_GOOGLE_GENERATIVE_AI_API_KEY`~~ (Done, T12)
- `.cursor` symlink; `internal/`, `rlse/`, `prd.csv`, `coding-prompt.md`, `startup-auth.pdf`, `url-map-backup.yaml`
- Customer demos under `apps/askable/src/components/customers/*`, `src/app/customer/*`, `public/*-homepage.png`
- Tracked test artifacts: `apps/askable/test-results/`, `playwright-report*/`, `.nyc_output/`, `perf-run.log`; dashboard equivalents
- RNNoise `.node` / `.o` under `apps/askable/src/lib/native/rnnoise/`
- K8s / deploy: `apps/*/k8s/`, `scripts/deploy/`, GCP project `gentic-451209`, `db.gentic.in`

### History only (do not republish)

- All rows marked “No (history)” in §3.4 — especially `apps/askable/gentic_data.sql` / `gentic_prod.sql` and every historical `.env*` listed there

### On-disk ignored (do not copy into public artifacts)

- Local `apps/*/.env*`, `packages/database/.env*`, `packages/lib/.env.local`, etc. (except committed `.env.example` / samples)

---

## Appendix B — Suggested public repo layout

```text
gentic-starter/          # or renamed OSS product
  apps/starter/          # extracted from apps/gentic-starter
  packages/mvp-app-template/
  LICENSE
  NOTICE
  README.md
  CONTRIBUTING.md
  CODE_OF_CONDUCT.md
  SECURITY.md
  .env.example
  .github/workflows/{ci,gitleaks}.yml
```

Exact layout may follow the existing publish script; keep the extract **self-contained** (no `@repo/*` dependency on private packages unless those packages are also published and scrubbed).

---

## Appendix C — Related audit notes

This plan was produced from a full-repo secret and open-source
readiness audit (current tree + git history + ignored env files).
Re-run scanners after Phase 0 and again at the Phase 5 gate; treat
this document as the checklist of record until the Status line is
updated to **Ready to publish**. T24 is Done with the
historical-`.env*` waiver. T26 is Done (2026-12-20) with the
post-publish admin-login decision recorded.
