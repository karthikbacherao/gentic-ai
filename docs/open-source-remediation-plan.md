# Open-Source Remediation Plan

**Status:** Not ready to publish  
**Last updated:** 2026-11-24  
**Goal:** Make a safe public release without leaking credentials, PII, customer content, or proprietary infra.

**Recommended publish surface:** a **new, history-free** repository containing only:

- `apps/gentic-starter`
- `packages/mvp-app-template`
- (optional later) sanitized `packages/themes` / `packages/ui` after MUI X Pro removal

Keep the full monorepo (Askable, platform services, k8s, customer demos, `rlse/`, `internal/`) **private**.

Do **not** push this repo’s existing git history to a public remote. Secrets and a production SQL dump remain in history even after files were deleted from `HEAD`.

---

## Task tracker

Master checklist. Use **Status** as you execute (`Todo` → `In progress` → `Done`). Detail for each item is in the phases below.

| ID | Task | Recommended remediation | Final outcome | Status |
|---|---|---|---|---|
| T01 | Rotate Supabase / Postgres credentials | Rotate DB passwords for every project that appeared in Dockerfiles or historical `.env*`; rotate service-role keys; re-check RLS | Old passwords/keys revoked; apps use new secrets from env/secret manager only | Todo |
| T02 | Rotate Upstash Redis credentials | Rotate token for `divine-robin-25580` (and any other Upstash keys in history); update local env | Hardcoded/historical Redis tokens unusable | Todo |
| T03 | Rotate AI provider keys | Rotate OpenAI, Anthropic, Gemini/Google API keys; disable long-lived browser-exposed Gemini keys | Provider keys rotated; no long-lived key in client bundles | Todo |
| T04 | Rotate Stripe / OAuth / NEXTAUTH secrets | Rotate Stripe secret + webhook secret; Google/GitHub OAuth secrets; `NEXTAUTH_SECRET` | Payment and login secrets rotated; webhooks reconfigured | Todo |
| T05 | Rotate SaaS / CRM / telephony keys | Rotate Twilio, Exotel, HubSpot, Lemlist, MailerLite, SendGrid, Resend, Calendly, Cal.com, Salesforce, Zoho, Firecrawl, Trigger.dev, LangSmith, Hume, SerpAPI, Loggly | All third-party integrations use new credentials | Todo |
| T06 | Rotate internal service tokens | Rotate `PLATFORM_PROVISION_SECRET`, `STUDIO_SERVICE_TOKEN`, Askable/WM/agent-mem tokens, JWT signing secrets; invalidate sessions | Service-to-service auth uses new secrets; old tokens rejected | Todo |
| T07 | Remove DB password from Dockerfiles | Delete `DATABASE_URL=${…:-postgres://…password…}` defaults in knowledge-source and dashboard Dockerfiles; require ARG/runtime env | Dockerfiles contain no credentials; builds fail closed without secrets | Todo |
| T08 | Remove hardcoded Upstash client | Change `packages/lib/src/redis/index.js` to read URL/token from env and throw if missing | No Redis credentials in source | Todo |
| T09 | Remove Supabase URL/JWT code fallbacks | Require env in `apps/knowledge-source/src/lib/supabase.ts`; no production string defaults | Supabase client cannot start without explicit env | Todo |
| T10 | Fail closed on missing JWT secret | Remove `'change-me-in-production'` from askable JWT helpers; throw outside tests | Forged JWTs impossible when env is unset | Todo |
| T11 | Stop copying `.env.production` into images | Remove `COPY …/.env.production` from askable/KS Dockerfiles; inject secrets at runtime; fix `.dockerignore` | Images never bake full env files | Todo |
| T12 | Stop shipping Gemini keys via `NEXT_PUBLIC_` | Mint ephemeral tokens from a server route; update Live hooks / widget bundles; drop public long-lived key | Browser never receives a durable provider API key | Todo |
| T13 | Tighten ignore rules | Extend `.gitignore` / `.dockerignore` for keys, certs, service accounts, dumps, test reports, `.trigger/` | Accidental commits/builds of secrets and junk blocked | Todo |
| T14 | Decide PII dump / GDPR-DPDP response | Legal review of historical `gentic_data.sql`; never publish that history; notify if required | Documented legal decision; dump never in public history | Todo |
| T15 | Choose publish scope | Prefer new repo with `gentic-starter` + `mvp-app-template` only; keep monorepo private | Written scope decision; no accidental full-monorepo publish | Todo |
| T16 | Replace proprietary license | Pick MIT or Apache-2.0; replace `LICENSE`/`COPYRIGHT`; set `package.json` `license`; add `NOTICE` | Public repo is legally open-source | Todo |
| T17 | Resolve commercial dependencies | Drop or document MUI X Pro/Premium/generator; exclude `@cursor/sdk` from public extract; keep RNNoise LICENSE | Public consumers are not forced into unlicensed commercial deps | Todo |
| T18 | Scrub starter for local-first OSS | Local DB default; optional hosted platform; env-driven demo creds; sanitize remotes/brand/personal paths | Fresh clone runs without production Gentic credentials | Todo |
| T19 | Strip private / customer / infra content | Exclude customer demos, screenshots, `internal/`, `rlse/`, k8s/GCP inventory, `.cursor` symlink, test artifacts, binaries | Public tree has no customer IP, PII, or live infra map | Todo |
| T20 | Ship complete `.env.example` files | Placeholders/empty values only for every public app; document required vars | Contributors know every required secret name without seeing real values | Todo |
| T21 | Create history-free public repository | Extract via publish script / fresh `git init`; new remote; never push this 377-commit history | Public remote has clean history with zero known secret blobs | Todo |
| T22 | Add contributor docs | Public README quickstart, CONTRIBUTING, CODE_OF_CONDUCT, SECURITY.md, issue/PR templates | External contributors can onboard and report vulns safely | Todo |
| T23 | Add CI with secret scanning | PR CI: lint, typecheck, tests; gitleaks/trufflehog; fork-safe workflows | Secrets and broken builds caught before merge | Todo |
| T24 | Run pre-publish gate | gitleaks + trufflehog + pattern greps; blank-machine clone/install/test; manual file-list review | Gate checklist signed off; repo may go public | Todo |
| T25 | Post-publish hygiene | Keep scanners in CI; prefer ephemeral tokens; rotate high-value keys periodically | Ongoing safe open-source maintenance | Todo |

---

## Success criteria (publish gate)

Publish only when **all** of the following are true:

1. Every credential listed in [Phase 0](#phase-0--containment-do-immediately) has been rotated and old values revoked.
2. No hardcoded secrets, secret fallbacks, or `COPY .env*` remain in the code that will be published.
3. Public tree is a **fresh git history** (or history rewritten *and* credentials rotated anyway).
4. `gitleaks` and `trufflehog` pass on the public tree and its full history.
5. Clean clone on a blank machine: install → migrate/seed (local) → unit tests → app boots.
6. License, README, CONTRIBUTING, and SECURITY docs are OSS-ready; no proprietary “all rights reserved” notice on the public repo.
7. No customer brand assets, production PII, or live GCP/k8s inventory in the public tree.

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
| `Dockerfile-knowledge-source` | `DATABASE_URL` default embeds live DB password | Remove default; require build `ARG` / runtime env; fail if missing |
| `apps/knowledge-source/Dockerfile` | Same | Same |
| `apps/dashboard/Dockerfile` | Same | Same |
| `packages/lib/src/redis/index.js` | Hardcoded Upstash URL + token | Read from env; throw if unset |
| `apps/knowledge-source/src/lib/supabase.ts` | Hardcoded Supabase URL + JWT fallback | Require `SUPABASE_URL` / key env; no production fallback |
| `apps/askable/src/lib/jwt.ts` / `jwt.js` | Fallback `'change-me-in-production'` | Fail closed if `JWT_SECRET` / `WEBSOCKET_JWT_SECRET` unset in non-test |
| `Dockerfile-askable-app` | `COPY …/.env.production` | Delete; inject secrets at runtime |
| `Dockerfile-ks.gentic.in` | Same | Same |

### 0.3 Stop browser-exposed API keys

`NEXT_PUBLIC_GOOGLE_GENERATIVE_AI_API_KEY` is read from client hooks and shipped in `askable.js` / `askable-native.js`.

**Plan:**

1. Add a server route that mints **ephemeral** Gemini / Live API tokens (short TTL, scoped).
2. Update hooks to accept a token from that route (or a parent-provided `apiKey`), not a long-lived public env key.
3. Remove `NEXT_PUBLIC_GOOGLE_GENERATIVE_AI_API_KEY` from examples and production configs.
4. Document the pattern in the public README / SECURITY notes.

### 0.4 Working-tree hygiene

- Do not zip, rsync, or Docker-build from a dirty tree that includes local `.env*` for any “public” artifact.
- Confirm root `.dockerignore` **ignores** all `.env*` (today some ignore lines are commented out — fix that).
- Confirm root `.gitignore` covers: `.env*`, `*.pem`, `*.key`, `*.p12`, `*.pfx`, `id_rsa*`, `service-account*.json`, `credentials*.json`, `.trigger/`, `test-results/`, `playwright-report*/`, `.nyc_output/`.

### 0.5 PII / dump awareness

Historical `apps/askable/gentic_data.sql` (~11MB) contains real emails, phones, auth hashes, and OIDC tokens.

- Never publish that history.
- Decide whether GDPR / DPDP notification is required for affected parties (legal call).
- If this remote is ever forked or mirrored, scrub with `git filter-repo` **and** assume credentials are still burned.

**Phase 0 exit:** all listed secrets rotated; hardcoded fallbacks removed on `main`; secret scan of `HEAD` clean for known patterns.

---

## Phase 1 — Decide scope and licensing

### 1.1 Publish scope decision

| Option | Recommendation |
|---|---|
| **A. Starter + mvp-app-template only** (new repo) | **Preferred.** Lowest risk; `publish-gentic-starter-template.sh` already exists. |
| B. Shared UI/themes packages too | Only after removing MUI X Pro/Premium/generator and scrubbing brand-specific CMS. |
| C. Full monorepo | **Not recommended.** Shared Prisma domain, Askable product IP, customer demos, GCP/k8s layout, huge secret history. |

Document the decision in this file’s Status line once made.

### 1.2 License

Current `LICENSE` / `COPYRIGHT` are proprietary (“All rights reserved”).

1. Choose **MIT** or **Apache-2.0** for the public extract.
2. Replace `LICENSE` (and `COPYRIGHT` if shipped).
3. Set `"license"` on each published `package.json`.
4. Add `NOTICE` for third-party attributions (e.g. RNNoise BSD-3 if included).
5. Update README badge / License section; remove “Proprietary / confidential” language.
6. Strip or rewrite per-file proprietary copyright headers on files that ship publicly.

### 1.3 Dependency license blockers

| Dependency | Issue | Action before public |
|---|---|---|
| `@mui/x-data-grid-pro` / Premium / generator | Commercial | Remove from public packages or document that consumers need their own MUI X license |
| `@cursor/sdk` | Proprietary | Keep out of public extract (gentic-studio stays private) |
| Vendored RNNoise | BSD-3 — OK if LICENSE kept | Ship source + NOTICE; do not commit `.o` / `.node` binaries |

### 1.4 What stays private

- Apps: `askable`, `dashboard`, `startup-studio`, `gentic-studio`, `knowledge-source`, `workflow-manager`, `agent-runtime`, `agent-mem`, onboarding/voice agents
- Paths: `internal/`, `rlse/`, root `prd.csv`, `coding-prompt.md`, `startup-auth.pdf`, `scripts/gke`, `scripts/deploy`, root Dockerfile variants with prod wiring
- Content: customer demos under `apps/askable/src/components/customers/*`, customer screenshots, SkinQ / industry demo SQL tied to real brands
- Infra identifiers: GCP project `gentic-451209`, internal IPs, `db.gentic.in`, production Cloud Run / url-map backups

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

### 2.2 Starter-specific scrub

- [ ] Default to **local DB** mode; hosted Gentic Platform API optional, not required for first run
- [ ] Replace hard demo credentials with env-driven values; document in `.env.example`
- [ ] Neutralize brand-locked copy if the OSS name differs from “Gentic”
- [ ] Remove or sanitize personal GitHub usernames / org names in scripts (e.g. publish script remotes)
- [ ] Ensure `AGENTS.md` / Cloud Agents docs do not require private `.cursor` content

### 2.3 Remove from any public tree

- [ ] Tracked `.cursor` symlink (`→ /Users/…/work/cursor`)
- [ ] `test-results/`, `playwright-report*/`, `.nyc_output/`, `perf-run.log`, large trace zips
- [ ] Compiled native binaries (`.o`, `.node`) under RNNoise vendor trees
- [ ] Customer components, homepage screenshots, third-party `knowledge.md` podcast text
- [ ] Internal SEO / workflow files hardcoding employee emails
- [ ] Absolute `/Users/<name>/…` paths in any committed artifacts

### 2.4 Env documentation

Public extract must ship complete `.env.example` files for every runnable app included, covering required vars with **empty** values and short comments. Do not document private-only platform tokens unless that app is public.

**Phase 2 exit:** public file list reviewed; secret-pattern grep clean; starter boots locally without production credentials.

---

## Phase 3 — New repository (history strategy)

### 3.1 Preferred: fresh repo

1. Run / adapt `apps/gentic-starter/scripts/publish-gentic-starter-template.sh` (or equivalent extract).
2. `git init` in the extract; single initial commit.
3. Create a **new** GitHub (or other) repo under the intended public org.
4. Push only the fresh history.
5. Leave this Cloud Source / private remote unchanged and private.

### 3.2 If history must be kept (discouraged)

1. Use `git filter-repo` (or BFG) to purge all `.env*`, `gentic_data.sql`, `gentic_prod.sql`, test artifacts, `.trigger/`, and known secret blobs.
2. Force-rotate **all** Phase 0 credentials anyway (filter does not un-leak past clones).
3. Re-scan full rewritten history with gitleaks + trufflehog.
4. Still prefer a new remote name so old mirrors are not confused with the public project.

### 3.3 Identity / metadata

- Prefer org/noreply emails on public commits.
- Do not carry over remotes pointing at `source.developers.google.com` or personal Gmail in published docs.

**Phase 3 exit:** public remote contains only intended files; history has zero known secret paths.

---

## Phase 4 — Contributor and CI readiness

### 4.1 Docs to add in the public repo

| Doc | Purpose |
|---|---|
| `README.md` | What it is, prerequisites, local quickstart, architecture pointer |
| `CONTRIBUTING.md` | Branching, tests, PR expectations |
| `CODE_OF_CONDUCT.md` | Community norms |
| `SECURITY.md` | How to report vulnerabilities (project role email, not personal) |
| `LICENSE` + `NOTICE` | OSS terms + attributions |
| Issue / PR templates | Structured contributions |

### 4.2 CI (minimum)

- [ ] Lint / typecheck / unit tests on PRs
- [ ] **gitleaks** (or trufflehog) on every PR and on default branch
- [ ] Fork-safe workflows: no jobs that hit production URLs or use org secrets on `pull_request` from forks without care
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

## Phase 5 — Pre-publish gate (checklist)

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

- [ ] File list: no `.env` (except `.example` / `.sample`), no SQL dumps, no customer PNGs
- [ ] Dockerfiles: no secret defaults, no env file copies
- [ ] License is OSS; README is contributor-facing
- [ ] Blank-machine: `npm install` → tests → app starts with local env
- [ ] Legal OK on PII dump exposure risk (even if dump not in public history)

**Only then** flip the GitHub repo to public (or open PRs for external contributors).

---

## Phase 6 — After going public (ongoing)

1. Keep secret scanning in CI forever.
2. Prefer ephemeral tokens / short-lived credentials in all new features.
3. Never commit `.env*`; use secret managers for deploy.
4. Quarterly: rotate high-value keys (DB, OAuth, Stripe, provider AI keys).
5. If a secret is ever committed: rotate first, then purge history, then notify if required.

---

## Ownership and sequencing

| Phase | Owner (fill in) | Target | Depends on |
|---|---|---|---|
| 0 Containment | | Immediate | — |
| 1 Scope + license | | After Phase 0 start | Legal / product decision |
| 2 Scrub extract | | | Phase 1 |
| 3 New repo | | | Phase 2 |
| 4 Docs + CI | | | Phase 3 |
| 5 Gate + go public | | | Phase 4 |

---

## Appendix A — Known high-risk paths (reference)

### Current tree (fix before any extract)

- `packages/lib/src/redis/index.js`
- `Dockerfile-knowledge-source`, `apps/knowledge-source/Dockerfile`, `apps/dashboard/Dockerfile`
- `apps/knowledge-source/src/lib/supabase.ts`
- `apps/askable/src/lib/jwt.ts`, `apps/askable/src/lib/jwt.js`
- `Dockerfile-askable-app`, `Dockerfile-ks.gentic.in`
- Gemini Live hooks using `NEXT_PUBLIC_GOOGLE_GENERATIVE_AI_API_KEY`

### History only (do not republish)

- `packages/database/.env*`
- `apps/askable/.env*`
- `apps/askable/.integrations.env.test`
- `apps/knowledge-source/.env.production`
- `apps/onboarding-agent/.env*`, `apps/onboard-voice-agent/.env*`
- `packages/lib/.env.local`
- `apps/askable/gentic_data.sql`, `apps/askable/gentic_prod.sql`

### On-disk ignored (do not copy into public artifacts)

- Local `apps/*/.env*`, `packages/database/.env*`, `packages/lib/.env.local`, etc.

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

This plan was produced from a full-repo secret and open-source readiness audit (current tree + git history + ignored env files). Re-run scanners after Phase 0 and again at the Phase 5 gate; treat this document as the checklist of record until the Status line is updated to **Ready to publish**.
