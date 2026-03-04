/**
 * Sections that a role prompt file provides for the system prompt builder.
 * All prompts are defined as separate string literals at the top of each file
 * and returned via getXxxRoleSections().
 */
export interface RolePromptSections {
  /** Role-specific voice and channel guidelines. */
  voiceGuidelines: string;
  /** Role-specific base values (empathy, resolution, decision patterns). */
  baseValues: string;
  /** Main role overlay content (behavioral expectations, discipline). */
  roleOverlay: string;
}
