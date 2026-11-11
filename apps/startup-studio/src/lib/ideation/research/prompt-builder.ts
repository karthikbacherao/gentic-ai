import type { ResearchRunConfig } from '@/lib/ideation/artifacts/backlog-schema';
import type { OpportunityGridSpec } from '@/lib/ideation/artifacts/boundary-schema';

export function buildResearchBrief(input: {
  grid: OpportunityGridSpec;
  frameworkId: string;
  frameworkLabel: string;
  config: ResearchRunConfig;
}): string {
  const { grid, frameworkLabel, config } = input;
  const tracks = config.tasks
    .filter((t) => t.enabled)
    .map((task, index) => {
      const parts = [
        task.params.competitors?.length
          ? `competitors: ${task.params.competitors.join(', ')}`
          : null,
        task.params.communities?.length
          ? `communities: ${task.params.communities.join(', ')}`
          : null,
        task.params.keywords?.length ? `keywords: ${task.params.keywords.join(', ')}` : null,
        task.params.urls?.length ? `urls: ${task.params.urls.join(', ')}` : null,
        task.params.focus ? `focus: ${task.params.focus}` : null,
      ].filter(Boolean);
      return `${index + 1}) [${task.type}] ${parts.join('; ') || 'default market scan'}`;
    });

  return [
    'You are researching painful, frequent, monetizable B2B workflow problems inside this locked search boundary:',
    `- Vertical: ${grid.targetVertical}`,
    `- Buyer class: ${grid.targetBuyerClass}`,
    `- ACV floor: $${grid.acvFloorUsd}`,
    `- Allowed models: ${grid.allowedModels.join(', ')}`,
    `- Disqualified: ${grid.disqualifiedCategories.join(', ')}`,
    '',
    `Selected ideation pathway: ${frameworkLabel}.`,
    '',
    'Execute the following research tracks (respect founder edits):',
    ...tracks,
    '',
    'Output a technical research report with:',
    '1. Executive summary',
    '2. Candidate problem opportunities (8–15) — each with: title, pain summary, who feels it, evidence quotes, source URLs, estimated frequency, budget signals',
    '3. Citation list',
    '',
    'If figures are unavailable, say so explicitly — do not invent ACV numbers.',
    'Stay inside the search boundary; reject B2C / low-ACV tarpits.',
  ].join('\n');
}
