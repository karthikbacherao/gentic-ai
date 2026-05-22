/**
 * Packaged **SkillsRegistry** skill ids (`skills/defs/*.yaml` **skillId** values).
 */
export const PACKAGED_SKILL_IDS = [
  'askable.email_tone',
  'askable.hitl_send_reviewer_email',
  'askable.hitl_resolve_approval',
  'askable.registry_read_placeholder',
  'tool.crm.read_contacts',
  'tool.crm.update_contact',
  'tool.email.send',
  'tool.calendar.meeting.create',
  'tool.calendar.meeting.cancel',
  'tool.phone.call.trigger',
  'tool.phone.transcription.accept',
] as const;

export type PackagedSkillId = (typeof PACKAGED_SKILL_IDS)[number];
