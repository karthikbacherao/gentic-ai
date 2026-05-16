import { askbSettings } from '@/lib/db/operations';

const SKILL_ENHANCEMENT_PREFIX = `skill-enhancement:`;
const MAX_MARKDOWN_LENGTH = 50_000;

function buildEnhancementKey(skillKey: string): string {
  return `${SKILL_ENHANCEMENT_PREFIX}${skillKey}`;
}

export async function listSkillEnhancements(
  headers?: Record<string, string>
): Promise<Record<string, string>> {
  const rows = await askbSettings.list(
    {
      where: {
        key: {
          startsWith: SKILL_ENHANCEMENT_PREFIX,
        },
      },
      take: 500,
    },
    headers
  );

  const result: Record<string, string> = {};
  for (const row of Array.isArray(rows) ? rows : []) {
    if (!row?.key || typeof row.key !== 'string') {
      continue;
    }
    const skillKey = row.key.replace(SKILL_ENHANCEMENT_PREFIX, ``);
    const markdown =
      typeof row?.value?.markdownBody === `string`
        ? row.value.markdownBody
        : ``;
    result[skillKey] = markdown;
  }

  return result;
}

export async function getSkillEnhancement(
  skillKey: string,
  headers?: Record<string, string>
): Promise<string> {
  const normalizedSkillKey = skillKey.trim();
  if (!normalizedSkillKey) {
    return ``;
  }
  const key = buildEnhancementKey(normalizedSkillKey);
  const rows = await askbSettings.list({ where: { key }, take: 1 }, headers);
  const first = Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
  return typeof first?.value?.markdownBody === `string`
    ? first.value.markdownBody
    : ``;
}

export async function saveSkillEnhancement(
  skillKey: string,
  markdownBody: string,
  headers?: Record<string, string>
): Promise<void> {
  const normalizedSkillKey = skillKey.trim();
  if (!normalizedSkillKey) {
    throw new Error(`skillKey is required to save skill enhancement.`);
  }
  if (markdownBody.length > MAX_MARKDOWN_LENGTH) {
    throw new Error(`Enhancement markdown exceeds max length of ${MAX_MARKDOWN_LENGTH} characters.`);
  }

  const key = buildEnhancementKey(normalizedSkillKey);
  await askbSettings.upsert(
    key,
    {
      markdownBody,
      updatedAt: new Date().toISOString(),
    },
    headers
  );
}
