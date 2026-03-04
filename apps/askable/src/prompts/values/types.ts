/**
 * Sections that a value prompt file provides for the system prompt builder.
 * All prompts are defined as separate string literals at the top of each file
 * and returned via getXxxValueSections().
 */
export interface ValuePromptSections {
  /** Value-specific voice and tone guidelines. */
  voiceGuidelines: string;
  /** Value-specific agent values and decision influence. */
  agentValues: string;
  /** Main value overlay content. */
  valueOverlay: string;
}
