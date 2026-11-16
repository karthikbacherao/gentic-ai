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

  return `You are building a measurement-ready painted-door / Beta Waitlist landing from the mvp-app-template scaffold.

## Goals
- Ship a Next.js App Router landing with one route (or path) per experiment arm.
- Label clearly as Beta Waitlist / Concierge — do not invent a live product.
- Instrument events: page_view, cta_click, email_submit, survey_start, survey_complete.
- POST events to ${brief.eventIngestUrl} with Authorization: Bearer <EXPERIMENT_INGEST_TOKEN>.
- SEO: unique title/description/OG per arm; robots.txt + sitemap; AEO FAQ from approved copy.
- Quality gate: \`npm run build\` must pass before you finish.

## Brief
- Slug: ${brief.slug}
- Title: ${brief.title}
- Tenant: ${brief.tenantId}
- Locale: ${brief.locale || 'en'}
- Template: ${input.templateHint || 'packages/mvp-app-template'}

## Arms
${arms}

## Full brief JSON
\`\`\`json
${JSON.stringify(brief, null, 2)}
\`\`\`

## Rules
- Do not add platform login, Prisma product DB, or agent-native specs.
- Keep waitlist + 3-question survey + FAQ only.
- Wire EXPERIMENT_BRIEF_JSON (or public/brief.json), EVENT_INGEST_URL, EXPERIMENT_INGEST_TOKEN.
`;
}
