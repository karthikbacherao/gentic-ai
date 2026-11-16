import type { CreateExperimentLandingRequest } from './types';

/**
 * Cursor Cloud Agent prompt for painted-door landings.
 * Used when STUDIO_EXPERIMENT_LANDING_DRY_RUN is off and CURSOR_API_KEY is set.
 */
export function buildExperimentLandingPrompt(input: {
  brief: CreateExperimentLandingRequest;
  templateHint?: string;
}): string {
  const { brief } = input;
  const arms = brief.arms
    .map(
      (arm) =>
        `- ${arm.expId} (${arm.icpId}): path \`${arm.path}\`, utm \`${arm.utmCampaign}\`, hero “${arm.copy.hero}”`,
    )
    .join('\n');

  const ctx = brief.productContext;
  const productBlock = ctx
    ? `
## Product / app context (use this to write full landing copy)
- Product name: ${ctx.productName || brief.title}
- One-liner: ${ctx.oneLiner || '(derive from arm hero/subhead)'}
- Problem: ${ctx.problem || '(derive from proof bullets / FAQ)'}
- Audience: ${ctx.audience || '(derive from ICP / FAQ “Who is this for?”)'}
- Industry: ${ctx.industry || '(unknown)'}
- Value props: ${(ctx.valueProps || []).join(' · ') || '(use proofBullets)'}
- Differentiation: ${ctx.differentiation || '(keep concierge / painted-door honest)'}
`
    : `
## Product / app context
No \`productContext\` object was supplied. Infer a coherent product story from \`title\`, each arm’s hero/subhead/proofBullets/FAQ, and ICP labels — still label the page as Beta Waitlist / Concierge (not a live product).
`;

  return `You are upgrading a measurement-ready painted-door / Beta Waitlist landing scaffolded from **mvp-app-template**.

The scaffold already has Next.js App Router routes, brief injection, and event wiring. Your job is to turn each arm into a **full marketing landing page** with modern aesthetics — not a single hero + form stub.

## Goals
- Ship a Next.js App Router landing with one route (or path) per experiment arm (\`/e/[armId]\`).
- Label clearly as **Beta Waitlist / Concierge** — do not invent a live product or fake “buy now” flows.
- Instrument events: page_view, cta_click, email_submit, survey_start, survey_complete.
- POST events to ${brief.eventIngestUrl} with Authorization: Bearer <EXPERIMENT_INGEST_TOKEN>.
- SEO: unique title/description/OG per arm; robots.txt + sitemap; AEO FAQ from approved copy.
- Quality gate: \`npm run build\` must pass before you finish.

## Stack (required)
- **MUI (\`@mui/material\`)** for all UI — buttons, typography, containers, stacks, forms, dividers.
- Root layout **must** follow the gentic-starter App Router pattern:

\`\`\`tsx
import { AppRouterCacheProvider } from '@mui/material-nextjs/v15-appRouter';
import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider, createTheme } from '@mui/material/styles';

// inside <body>:
<AppRouterCacheProvider options={{ enableCssLayer: true }}>
  <ThemeProvider theme={theme}>
    <CssBaseline />
    {children}
  </ThemeProvider>
</AppRouterCacheProvider>
\`\`\`

- Keep a small local theme module (palette + typography). Prefer a modern light marketing look: strong type hierarchy, generous whitespace, restrained accent color — **not** a generic purple gradient or dark-mode-by-default shell unless the brief implies it.
- Do **not** introduce a second component system (no raw CSS card kits that bypass MUI). \`globals.css\` may only hold minimal resets.

## Landing composition (up to 5 sections per arm)
Build **3–5 sections** in order. Use approved brief copy as the source of truth; expand into full section copy grounded in the product context (do not invent unrelated features).

1. **Hero** — product/brand signal, headline (\`copy.hero\`), supporting sentence (\`copy.subhead\`), primary CTA (\`copy.ctaLabel\`) scrolling to waitlist. Concierge/beta disclosure chip or caption.
2. **Problem / why now** — pain, trigger, status-quo cost (from proof bullets / productContext.problem). One clear H2 + short body + optional bullets.
3. **Solution / outcomes** — what the beta/concierge offers and who it is for (audience). Keep claims honest for a painted door.
4. **Social proof / trust** — rewrite \`proofBullets\` as outcome-oriented points (or a short “what early partners get” list). Skip fake logos/testimonials.
5. **Waitlist + FAQ** — waitlist form + optional 3-question survey after email submit + FAQ (\`faqAeo\`). If you need to stay at 5 sections total, merge trust into solution and keep waitlist+FAQ as the final section(s).

Persist expanded section copy in \`public/brief.json\` under each arm as optional \`copy.sections\` (array of \`{ key, title, body?, bullets? }\`, max 5) so redeploys stay content-driven.

## Forms (accessibility / best practices)
- Every field has a **visible \`<InputLabel>\` / label** associated via \`htmlFor\` / \`id\` (or MUI \`TextField\` with \`label\` + \`InputLabelProps={{ shrink: true }}\` / static label pattern).
- Prefer **static labels above fields** (not placeholder-as-label). Placeholders are hints only.
- Use \`FormControl\` + \`FormHelperText\` for framing/errors; mark required fields; \`autoComplete\` on email.
- Waitlist: email required. Survey: three labeled text areas using \`surveyQuestions\`.
- Primary submit buttons use clear verbs (\`copy.ctaLabel\` / “Join waitlist” / “Submit responses”).
- Keep keyboard focus order logical; do not rely on color alone for errors.

## Brief
- Slug: ${brief.slug}
- Title: ${brief.title}
- Tenant: ${brief.tenantId}
- Locale: ${brief.locale || 'en'}
- Template: ${input.templateHint || 'packages/mvp-app-template'}
${productBlock}
## Arms
${arms}

## Full brief JSON
\`\`\`json
${JSON.stringify(brief, null, 2)}
\`\`\`

## Rules
- Do not add platform login, Prisma product DB, or agent-native specs.
- Keep waitlist + 3-question survey + FAQ only as conversion mechanics (no checkout).
- Wire EXPERIMENT_BRIEF_JSON (or public/brief.json), EVENT_INGEST_URL, EXPERIMENT_INGEST_TOKEN.
- Preserve path/UTM arm isolation and measurement events.
- After UI changes: \`npm install\` if you added MUI packages, then \`npm run build\`.
`;
}
