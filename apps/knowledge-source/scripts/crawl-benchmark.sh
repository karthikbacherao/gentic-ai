#!/usr/bin/env bash
# Sign up a new Askable user, start a site crawl, poll until complete, print timings.
#
# Usage:
#   ./apps/knowledge-source/scripts/crawl-benchmark.sh
#   SITE_URL=https://www.gentic.in CRAWL_MODE=SITEMAP MAX_PAGES=20 ./apps/knowledge-source/scripts/crawl-benchmark.sh
#
# Env:
#   ASKABLE_BASE_URL   default https://askable.gentic.in
#   KS_BASE_URL        default https://ks.gentic.in
#   SITE_URL           default https://www.gentic.in
#   CRAWL_MODE         BASIC | SITEMAP | FULL_SITE (default SITEMAP)
#   MAX_PAGES          default 20
#   POLL_INTERVAL_SEC  default 5
#   POLL_TIMEOUT_SEC   default 1800 (30 min)
#   BENCHMARK_EMAIL    optional fixed email (default crawl-bench-<epoch>@gentic.in)
#   BENCHMARK_PASSWORD default generated strong password
#   BENCHMARK_NAME     default Crawl Benchmark User

set -euo pipefail

command -v jq >/dev/null 2>&1 || { echo "jq is required" >&2; exit 1; }
command -v curl >/dev/null 2>&1 || { echo "curl is required" >&2; exit 1; }

ASKABLE_BASE_URL="${ASKABLE_BASE_URL:-https://askable.gentic.in}"
KS_BASE_URL="${KS_BASE_URL:-https://ks.gentic.in}"
SITE_URL="${SITE_URL:-https://www.gentic.in}"
CRAWL_MODE="${CRAWL_MODE:-SITEMAP}"
MAX_PAGES="${MAX_PAGES:-20}"
POLL_INTERVAL_SEC="${POLL_INTERVAL_SEC:-5}"
POLL_TIMEOUT_SEC="${POLL_TIMEOUT_SEC:-1800}"
# Print a heartbeat every N polls even if stage/pages unchanged (0 = off).
POLL_HEARTBEAT_EVERY="${POLL_HEARTBEAT_EVERY:-6}"
RUN_ID="${RUN_ID:-$(date +%s)}"
BENCHMARK_EMAIL="${BENCHMARK_EMAIL:-crawl-bench-${RUN_ID}@gentic.in}"
BENCHMARK_PASSWORD="${BENCHMARK_PASSWORD:-Crawl-Bench-${RUN_ID}!Aa1}"
BENCHMARK_NAME="${BENCHMARK_NAME:-Crawl Benchmark User}"

ASKABLE_BASE_URL="${ASKABLE_BASE_URL%/}"
KS_BASE_URL="${KS_BASE_URL%/}"

iso_ms() {
  python3 - <<'PY' "$1"
import sys
from datetime import datetime, timezone

raw = sys.argv[1].strip()
if raw.endswith("Z"):
    raw = raw[:-1] + "+00:00"
dt = datetime.fromisoformat(raw)
if dt.tzinfo is None:
    dt = dt.replace(tzinfo=timezone.utc)
print(int(dt.timestamp() * 1000))
PY
}

duration_human() {
  python3 - <<'PY' "$1"
import sys
ms = int(sys.argv[1])
if ms < 0:
    print("n/a")
    sys.exit(0)
s, rem = divmod(ms, 1000)
m, s = divmod(s, 60)
h, m = divmod(m, 60)
parts = []
if h:
    parts.append(f"{h}h")
if m or h:
    parts.append(f"{m}m")
parts.append(f"{s}.{rem // 100:01d}s")
print(" ".join(parts))
PY
}

echo "== Crawl benchmark =="
echo "Askable:  ${ASKABLE_BASE_URL}"
echo "KS:       ${KS_BASE_URL}"
echo "Site:     ${SITE_URL}"
echo "Mode:     ${CRAWL_MODE}  maxPages=${MAX_PAGES}"
echo "Email:    ${BENCHMARK_EMAIL}"
echo

# --- 1) Sign up ---
echo "-> Signing up..."
signup_json=$(curl -sS -X POST "${ASKABLE_BASE_URL}/api/auth/login" \
  -H "Content-Type: application/json" \
  -d "$(jq -nc \
    --arg email "$BENCHMARK_EMAIL" \
    --arg password "$BENCHMARK_PASSWORD" \
    --arg name "$BENCHMARK_NAME" \
    '{email: $email, password: $password, name: $name}')")

if [[ "$(jq -r '.success // false' <<<"$signup_json")" != "true" ]]; then
  echo "Signup failed:" >&2
  jq . <<<"$signup_json" >&2
  exit 1
fi

TENANT_ID=$(jq -r '.user.tenantId' <<<"$signup_json")
USER_ID=$(jq -r '.user.id' <<<"$signup_json")
ACCESS_TOKEN=$(jq -r '.session.access_token // empty' <<<"$signup_json")

if [[ -z "$TENANT_ID" || -z "$USER_ID" ]]; then
  echo "Signup response missing tenantId/userId" >&2
  jq . <<<"$signup_json" >&2
  exit 1
fi

if [[ -z "$ACCESS_TOKEN" ]]; then
  echo "No access_token in signup response (Supabase email confirmation may be required)." >&2
  echo "Confirm the account, then re-run with BENCHMARK_EMAIL and login flow, or disable confirm in dev." >&2
  jq '.session // .' <<<"$signup_json" >&2
  exit 1
fi

echo "   tenantId=${TENANT_ID}"
echo "   userId=${USER_ID}"

# --- 2) Register workspace website (tenant metadata) ---
echo "-> Adding website to workspace..."
tenant_json=$(curl -sS -X POST "${ASKABLE_BASE_URL}/api/askable/admin/tenants" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${ACCESS_TOKEN}" \
  -d "$(jq -nc --arg url "$SITE_URL" '{action: "add-website", siteRootUrl: $url}')")

if [[ "$(jq -r '.success // false' <<<"$tenant_json")" != "true" ]]; then
  echo "add-website failed:" >&2
  jq . <<<"$tenant_json" >&2
  exit 1
fi

# --- 3) Register WM definitions (best-effort) ---
echo "-> Registering knowledge WM definitions..."
curl -sS -X POST "${KS_BASE_URL}/api/wm/knowledge/register-definitions" \
  -H "Content-Type: application/json" \
  -d "$(jq -nc --arg tenantId "$TENANT_ID" '{tenantId: $tenantId}')" >/dev/null || true

# --- 4) Start crawl ---
echo "-> Starting crawl..."
wall_start_ms=$(python3 -c 'import time; print(int(time.time()*1000))')

crawl_json=$(curl -sS -X POST "${ASKABLE_BASE_URL}/api/askable/admin/knowledge/crawl" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${ACCESS_TOKEN}" \
  -d "$(jq -nc \
    --arg url "$SITE_URL" \
    --arg mode "$CRAWL_MODE" \
    --argjson maxPages "$MAX_PAGES" \
    '{siteRootUrl: $url, crawlMode: $mode, maxPages: $maxPages, autoAdvance: true}')")

if [[ "$(jq -r '.success // false' <<<"$crawl_json")" != "true" ]]; then
  echo "Crawl start failed:" >&2
  jq . <<<"$crawl_json" >&2
  exit 1
fi

JOB_ID=$(jq -r '.job.id' <<<"$crawl_json")
WM_INSTANCE_ID=$(jq -r '.wmInstanceId // .job.payload.wmInstanceId // empty' <<<"$crawl_json")
ADVANCE_STAGE=$(jq -r '.advance.stage // empty' <<<"$crawl_json")
DISCOVERED=$(jq -r '.advance.discoveredCount // empty' <<<"$crawl_json")
QUEUED=$(jq -r '.advance.pagesQueued // empty' <<<"$crawl_json")

if [[ -z "$JOB_ID" || "$JOB_ID" == "null" ]]; then
  echo "Crawl response missing job.id" >&2
  jq . <<<"$crawl_json" >&2
  exit 1
fi

echo "   jobId=${JOB_ID}"
[[ -n "$WM_INSTANCE_ID" ]] && echo "   wmInstanceId=${WM_INSTANCE_ID}"
[[ -n "$ADVANCE_STAGE" ]] && echo "   initialAdvance.stage=${ADVANCE_STAGE} discovered=${DISCOVERED} queued=${QUEUED}"

# --- 5) Poll until terminal ---
echo "-> Polling ingest status (every ${POLL_INTERVAL_SEC}s, timeout ${POLL_TIMEOUT_SEC}s)..."
poll_start_epoch=$(date +%s)
deadline=$(( poll_start_epoch + POLL_TIMEOUT_SEC ))
last_stage=""
last_pages_c=""
polls=0

while true; do
  polls=$((polls + 1))
  now=$(date +%s)
  if (( now > deadline )); then
    echo "Timed out after ${POLL_TIMEOUT_SEC}s" >&2
    exit 1
  fi

  status_json=$(curl -sS "${KS_BASE_URL}/api/ingest/status?tenantId=${TENANT_ID}&jobId=${JOB_ID}")
  if [[ "$(jq -r '.success // false' <<<"$status_json")" != "true" ]]; then
    echo "Status poll failed:" >&2
    jq . <<<"$status_json" >&2
    exit 1
  fi

  effective=$(jq -r '.status.effectiveStatus' <<<"$status_json")
  stage=$(jq -r '.status.stage // empty' <<<"$status_json")
  pages_q=$(jq -r '.status.crawl.pagesQueued // 0' <<<"$status_json")
  pages_c=$(jq -r '.status.crawl.pagesCompleted // 0' <<<"$status_json")
  children=$(jq -r '.status.children.total // 0' <<<"$status_json")
  started_at=$(jq -r '.status.startedAt // empty' <<<"$status_json")
  completed_at=$(jq -r '.status.completedAt // empty' <<<"$status_json")
  elapsed=$(( now - poll_start_epoch ))

  should_print=0
  if [[ "$stage" != "$last_stage" ]]; then
    should_print=1
    last_stage="$stage"
  fi
  if [[ "$pages_c" != "$last_pages_c" ]]; then
    should_print=1
    last_pages_c="$pages_c"
  fi
  if [[ "$POLL_HEARTBEAT_EVERY" -gt 0 && $(( polls % POLL_HEARTBEAT_EVERY )) -eq 0 ]]; then
    should_print=1
  fi

  if [[ "$should_print" -eq 1 ]]; then
    echo "   [poll ${polls} +${elapsed}s] stage=${stage:-?} effective=${effective} pages=${pages_c}/${pages_q} children=${children}"
  fi

  upper_effective=$(echo "$effective" | tr '[:lower:]' '[:upper:]')
  if [[ "$upper_effective" == "COMPLETED" || "$upper_effective" == "SUCCEEDED" ]]; then
    break
  fi
  if [[ "$upper_effective" == "FAILED" || "$upper_effective" == "CANCELLED" ]]; then
    echo "Crawl failed:" >&2
    jq '.status' <<<"$status_json" >&2
    exit 1
  fi

  sleep "$POLL_INTERVAL_SEC"
done

wall_end_ms=$(python3 -c 'import time; print(int(time.time()*1000))')
wall_ms=$((wall_end_ms - wall_start_ms))

job_started_ms=""
job_completed_ms=""
job_duration_ms=""
if [[ -n "$started_at" && -n "$completed_at" ]]; then
  job_started_ms=$(iso_ms "$started_at")
  job_completed_ms=$(iso_ms "$completed_at")
  job_duration_ms=$((job_completed_ms - job_started_ms))
fi

echo
echo "== Results =="
echo "tenantId:        ${TENANT_ID}"
echo "userId:          ${USER_ID}"
echo "jobId:           ${JOB_ID}"
echo "wmInstanceId:    ${WM_INSTANCE_ID:-n/a}"
echo "pagesQueued:     ${pages_q}"
echo "pagesCompleted:  ${pages_c}"
echo "childJobs:       ${children}"
echo "stage:           ${stage}"
echo "startedAt:       ${started_at:-n/a}"
echo "completedAt:     ${completed_at:-n/a}"
echo "jobDuration:     $(duration_human "${job_duration_ms:-0}") (${job_duration_ms:-n/a} ms)"
echo "wallClock:       $(duration_human "$wall_ms") (${wall_ms} ms)"
echo
echo "Status URL:"
echo "  ${KS_BASE_URL}/api/ingest/status?tenantId=${TENANT_ID}&jobId=${JOB_ID}"
echo "Crawl URL:"
echo "  ${KS_BASE_URL}/api/ingest/crawl/${JOB_ID}?tenantId=${TENANT_ID}"
