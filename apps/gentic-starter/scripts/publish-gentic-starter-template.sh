#!/usr/bin/env bash
# Publish this gentic-starter app as a standalone GitHub template repo
# (used by Studio scaffold via repos/.../generate).
#
# Usage (from apps/gentic-starter, or via npm scripts):
#   ./scripts/publish-gentic-starter-template.sh
#   npm run publish:template
#   npm run publish:template:dry
#   GITHUB_ORG=gentic-ai GITHUB_TEMPLATE_REPO=gentic-starter npm run publish:template
#
# Auth / identity (override with env):
#   remote: GITHUB_TEMPLATE_REMOTE (default git@github.com:ORG/REPO.git)
#   committer: GIT_AUTHOR_NAME / GIT_AUTHOR_EMAIL (default Karthik Bacherao)
# Optional for marking is_template / creating missing repo:
#   - gh auth session, or GITHUB_TOKEN / GH_TOKEN
#
# What it does:
#   1. Copies this app into a clean temp worktree (no node_modules / .env / .next)
#   2. Force-pushes that tree over SSH to the template repo (default main)
#   3. Assumes the remote is already a GitHub template (is_template). Pass
#      --mark-template only if you need the API call (requires org-visible gh/token).
#
# IMPORTANT: This overwrites the remote template branch history for a clean
# standalone snapshot. Existing generated apps are unaffected.
# This script is monorepo-only and is excluded from the published snapshot.

set -euo pipefail

SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
MONOREPO_ROOT="$(git -C "$SRC" rev-parse --show-toplevel 2>/dev/null || true)"
if [[ -z "$MONOREPO_ROOT" ]]; then
  MONOREPO_ROOT="$(cd "$SRC/../.." && pwd)"
fi
ORG="${GITHUB_ORG:-gentic-ai}"
REPO="${GITHUB_TEMPLATE_REPO:-gentic-starter}"
BRANCH="${GITHUB_TEMPLATE_BRANCH:-main}"
REMOTE_URL="${GITHUB_TEMPLATE_REMOTE:-}"
GIT_USER_NAME="${GIT_AUTHOR_NAME:-}"
GIT_USER_EMAIL="${GIT_AUTHOR_EMAIL:-}"
DRY_RUN=0
ALLOW_DIRTY=0
MARK_TEMPLATE=0

usage() {
  cat <<'EOF'
Usage: publish-gentic-starter-template.sh [options]

Options:
  --dry-run          Stage the standalone tree and print actions; do not push
  --allow-dirty      Allow monorepo working tree to be dirty
  --mark-template    Best-effort PATCH is_template=true (needs org-visible gh/token)
  --org NAME         GitHub org/owner (default: gentic-ai or GITHUB_ORG)
  --repo NAME        Template repo name (default: gentic-starter or GITHUB_TEMPLATE_REPO)
  --branch NAME      Branch to push (default: main)
  -h, --help         Show help

Env:
  GITHUB_ORG, GITHUB_TEMPLATE_REPO, GITHUB_TEMPLATE_BRANCH
  GITHUB_TEMPLATE_REMOTE   Override git remote URL
                           (default: git@github.com:ORG/REPO.git)
  GIT_AUTHOR_NAME / GIT_AUTHOR_EMAIL
                           Commit identity (default: Karthik Bacherao / karthik.bacherao@gentic.in)
  GITHUB_TOKEN / GH_TOKEN  Optional; used with --mark-template / repo create
EOF
}

if [[ -z "$REMOTE_URL" ]]; then
  REMOTE_URL="git@github.com:${ORG}/${REPO}.git"
fi
if [[ -z "$GIT_USER_NAME" ]]; then
  GIT_USER_NAME="Karthik Bacherao"
fi
if [[ -z "$GIT_USER_EMAIL" ]]; then
  GIT_USER_EMAIL="karthik.bacherao@gentic.in"
fi

while [[ $# -gt 0 ]]; do
  case "$1" in
    --dry-run) DRY_RUN=1; shift ;;
    --allow-dirty) ALLOW_DIRTY=1; shift ;;
    --mark-template) MARK_TEMPLATE=1; shift ;;
    --org) ORG="$2"; shift 2 ;;
    --repo) REPO="$2"; shift 2 ;;
    --branch) BRANCH="$2"; shift 2 ;;
    -h|--help) usage; exit 0 ;;
    *)
      echo "Unknown arg: $1" >&2
      usage >&2
      exit 1
      ;;
  esac
done

if [[ ! -f "$SRC/package.json" || ! -f "$SRC/AGENTS.md" ]]; then
  echo "ERROR: $SRC does not look like gentic-starter (need package.json + AGENTS.md)" >&2
  exit 1
fi

if [[ "$ALLOW_DIRTY" -ne 1 ]]; then
  if ! git -C "$MONOREPO_ROOT" diff --quiet || ! git -C "$MONOREPO_ROOT" diff --cached --quiet; then
    echo "ERROR: monorepo working tree is dirty. Commit/stash first, or pass --allow-dirty." >&2
    exit 1
  fi
fi

TOKEN="${GITHUB_TOKEN:-${GH_TOKEN:-}}"
have_gh=0
if command -v gh >/dev/null 2>&1 && gh auth status >/dev/null 2>&1; then
  have_gh=1
fi

STAGE="$(mktemp -d "${TMPDIR:-/tmp}/gentic-starter-template.XXXXXX")"
cleanup() { rm -rf "$STAGE"; }
trap cleanup EXIT

echo "==> Staging standalone copy from $SRC"
rsync -a \
  --delete \
  --exclude '.git/' \
  --exclude 'node_modules/' \
  --exclude '.next/' \
  --exclude 'dist/' \
  --exclude 'coverage/' \
  --exclude 'playwright-report/' \
  --exclude 'test-results/' \
  --exclude '.turbo/' \
  --exclude '.cursor/' \
  --exclude '.DS_Store' \
  --exclude '*.tsbuildinfo' \
  --exclude 'next-env.d.ts' \
  --exclude '.env' \
  --exclude '.env.*' \
  --include '.env.example' \
  --exclude 'src/generated/' \
  --exclude 'scripts/publish-gentic-starter-template.sh' \
  "$SRC/" "$STAGE/"

# Ensure .env.example is present even with the .env.* exclude above.
if [[ -f "$SRC/.env.example" && ! -f "$STAGE/.env.example" ]]; then
  cp "$SRC/.env.example" "$STAGE/.env.example"
fi

# Stamp publish metadata (not secrets).
MONOREPO_SHA="$(git -C "$MONOREPO_ROOT" rev-parse HEAD)"
MONOREPO_BRANCH="$(git -C "$MONOREPO_ROOT" rev-parse --abbrev-ref HEAD 2>/dev/null || echo unknown)"
cat >"$STAGE/.gentic-template-source.json" <<EOF
{
  "source": "gentic-app-base-2/apps/gentic-starter",
  "monorepoCommit": "${MONOREPO_SHA}",
  "monorepoBranch": "${MONOREPO_BRANCH}",
  "publishedAt": "$(date -u +"%Y-%m-%dT%H:%M:%SZ")",
  "templateRepo": "${ORG}/${REPO}"
}
EOF

# Make sure the published repo is clearly a template snapshot.
if [[ -f "$STAGE/README.md" ]] && ! grep -q 'GitHub template' "$STAGE/README.md"; then
  {
    echo ""
    echo "---"
    echo ""
    echo "## GitHub template"
    echo ""
    echo "This repository is the **standalone GitHub template** Studio uses to scaffold MVP apps"
    echo "(\`POST /repos/${ORG}/${REPO}/generate\`). It is published from"
    echo "\`apps/gentic-starter\` in the Gentic monorepo via"
    echo "\`npm run publish:template\` (apps/gentic-starter)."
  } >>"$STAGE/README.md"
fi

FILE_COUNT="$(find "$STAGE" -type f | wc -l | tr -d ' ')"
echo "    staged files: $FILE_COUNT"
echo "    remote: $REMOTE_URL ($BRANCH)"

if [[ "$DRY_RUN" -eq 1 ]]; then
  echo "==> Dry-run only — would force-push staged tree (template flag assumed already set)"
  echo "    preview: ls $STAGE | head"
  ls -la "$STAGE" | head -30
  exit 0
fi

echo "==> Initializing git worktree and force-pushing to ${REMOTE_URL} (${BRANCH})"
echo "    committer: ${GIT_USER_NAME} <${GIT_USER_EMAIL}>"
git -C "$STAGE" init -q
git -C "$STAGE" checkout -q -b "$BRANCH"
git -C "$STAGE" add -A
if git -C "$STAGE" diff --cached --quiet; then
  echo "ERROR: nothing to commit in staged tree" >&2
  exit 1
fi

git -C "$STAGE" \
  -c user.name="$GIT_USER_NAME" \
  -c user.email="$GIT_USER_EMAIL" \
  commit -q -m "chore: publish standalone gentic-starter template from monorepo ${MONOREPO_SHA:0:12}"

# Repo create via gh is optional — SSH push is authoritative. Skip create when
# the remote already answers (gh often can't see org repos under a personal login).
if git ls-remote --exit-code "$REMOTE_URL" HEAD >/dev/null 2>&1 \
  || git ls-remote --exit-code "$REMOTE_URL" "refs/heads/${BRANCH}" >/dev/null 2>&1; then
  echo "==> Remote reachable via SSH — skipping repo create"
elif [[ "$have_gh" -eq 1 ]]; then
  echo "==> Remote not reachable; attempting gh repo create (best-effort)"
  if ! gh repo create "${ORG}/${REPO}" --private --description "Gentic Starter — Studio MVP template" -y >/dev/null 2>/tmp/gentic-starter-gh-create.err; then
    echo "WARN: gh repo create failed (continuing to push): $(tr '\n' ' ' </tmp/gentic-starter-gh-create.err)" >&2
  fi
elif [[ -n "$TOKEN" ]]; then
  CREATE_STATUS="$(curl -sS -o /tmp/gentic-starter-create.json -w '%{http_code}' \
    -X POST \
    -H "Authorization: Bearer ${TOKEN}" \
    -H "Accept: application/vnd.github+json" \
    -H "X-GitHub-Api-Version: 2022-11-28" \
    "https://api.github.com/orgs/${ORG}/repos" \
    -d "{\"name\":\"${REPO}\",\"private\":true,\"description\":\"Gentic Starter — Studio MVP template\",\"is_template\":true}" || true)"
  if [[ "$CREATE_STATUS" != "201" && "$CREATE_STATUS" != "422" ]]; then
    echo "WARN: could not ensure repo exists via API (HTTP ${CREATE_STATUS}); continuing push" >&2
  fi
fi

git -C "$STAGE" remote add origin "$REMOTE_URL"
git -C "$STAGE" push --force -u origin "HEAD:${BRANCH}"

if [[ "$MARK_TEMPLATE" -eq 1 ]]; then
  if [[ "$have_gh" -eq 1 ]]; then
    echo "==> Marking ${ORG}/${REPO} as a GitHub template (best-effort)"
    if ! gh api \
      --method PATCH \
      -H "Accept: application/vnd.github+json" \
      "/repos/${ORG}/${REPO}" \
      -f is_template=true \
      >/dev/null 2>/tmp/gentic-starter-gh-template.err; then
      echo "WARN: could not set is_template=true via gh: $(tr '\n' ' ' </tmp/gentic-starter-gh-template.err)" >&2
    fi
  elif [[ -n "$TOKEN" ]]; then
    echo "==> Marking ${ORG}/${REPO} as a GitHub template (best-effort)"
    curl -sS -X PATCH \
      -H "Authorization: Bearer ${TOKEN}" \
      -H "Accept: application/vnd.github+json" \
      -H "X-GitHub-Api-Version: 2022-11-28" \
      "https://api.github.com/repos/${ORG}/${REPO}" \
      -d '{"is_template":true}' \
      >/dev/null || echo "WARN: could not set is_template=true via API" >&2
  else
    echo "WARN: --mark-template requested but no gh auth / GITHUB_TOKEN" >&2
  fi
else
  echo "==> Leaving is_template as-is (already set on remote; pass --mark-template to PATCH)"
fi

echo "==> Done"
echo "    Template: https://github.com/${ORG}/${REPO}"
echo "    Studio will scaffold via: POST /repos/${ORG}/${REPO}/generate"
echo "    Source commit: ${MONOREPO_SHA}"
