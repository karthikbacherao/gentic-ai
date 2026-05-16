/**
 * Packaged **SkillsRegistry** skill ids (`skills/defs/*.yaml` **skillId** values).
 */
export const PACKAGED_SKILL_IDS = [
  'askable.email_tone',
  'askable.hitl_send_reviewer_email',
  'askable.hitl_resolve_approval',
  'askable.registry_read_placeholder',
] as const;

export type PackagedSkillId = (typeof PACKAGED_SKILL_IDS)[number];
