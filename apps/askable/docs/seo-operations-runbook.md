# Askable SEO and GEO Operations Runbook

This runbook covers remaining operational tasks that are outside normal app code changes but required to close the SEO readiness plan end-to-end.

## 1) Crawlability Production Verification

### 1.1 WAF and security allowlist checks

Verify production security layers allow intended crawlers:

- Googlebot
- Bingbot
- Google-Extended
- GPTBot
- ChatGPT-User
- ClaudeBot
- PerplexityBot
- CCBot

Checklist:

- Confirm firewall and CDN rules do not challenge or block the user agents above on public routes.
- Confirm no bot mitigation setting blocks crawlers by ASN or region unexpectedly.
- Confirm `robots.txt` is publicly accessible with status `200`.
- Confirm no response headers or middleware paths produce bot-only denial on:
  - `/`
  - `/pricing`
  - `/contact`
  - `/agents`
  - `/industries/bfsi`
  - `/blog`
  - `/pdf-to-voice-ai-agent`

## 2) Search Console Inspection Procedure

Run URL inspection after each release for:

- `/`
- `/pricing`
- `/contact`
- `/agents`
- `/industries/bfsi`
- `/industries/ecommerce`
- `/industries/travel`
- `/industries/realestate`
- `/blog`
- `/multi-agent-workflows`
- `/pdf-to-voice-ai-agent`
- `/trust-security-safety`
- `/methodology`

For each URL, record:

- Crawl allowed (yes/no)
- Indexing allowed (yes/no)
- Canonical selected by Google
- Last crawl date
- Any rendering or blocked resource issues

## 3) CI/CD SEO Gate Verification

The app includes `npm run seo:health-check` in `apps/askable`.

Deployment owner checklist:

- Confirm pipeline runs `npm run seo:health-check` for staging and/or production URL targets.
- Confirm pipeline fails build on non-zero exit code.
- Confirm alert is configured on failed SEO health checks.

If pipeline cannot run external checks directly, execute post-deploy job and block promotion until successful.

## 4) GEO Monthly Scorecard

Track monthly visibility and retrieval health using this table:

| Month | Indexed key pages | AI crawler access incidents | Citation checks passed | Prompt audit coverage | Notes |
| --- | --- | --- | --- | --- | --- |
| YYYY-MM |  |  |  |  |  |

Suggested prompt audit themes:

- "voice ai for retail banking"
- "ai lead qualification for indian real estate"
- "ai sizing assistant for ecommerce"
- "voice ai for ota and tour operators"
- "pdf to voice ai agent"

For each prompt, capture:

- Whether Askable appears
- Whether answer references canonical pages
- Accuracy of summary against current pages

## 5) Parent Domain Authority Flow (gentic.in)

This is managed outside `apps/askable` and should be tracked by growth/SEO owners.

Checklist:

- Publish or update `gentic.in` products page with strong links to Askable pillar pages.
- Add contextual Askable links in parent-domain blog posts.
- Add footer/nav references on parent domain where relevant.
- Monitor referral sessions from `gentic.in` to `askable.gentic.in`.

## 6) Evidence Collection for Closeout

For completion sign-off, keep these artifacts:

- WAF and CDN rule screenshots or export
- URL inspection screenshots for all key routes
- CI run logs showing SEO gate pass/fail behavior
- Monthly GEO scorecard snapshots
- Prompt audit notes

