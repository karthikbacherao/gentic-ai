/**
 * Sections that an industry or category prompt file can provide for the
 * system prompt builder. All prompts are defined as separate string literals
 * at the top of each file and returned via getXxxSections().
 */
export interface IndustryPromptSections {
  /** Industry or category-specific principles overlay. */
  principles: string;
  /** Industry or category-specific tool-call behavior overlay. */
  toolCallBehaviors: string;
  /** Industry or category-specific compliance overlay. */
  compliance: string;
  /** Main domain/industry/category overlay content. */
  domainOverlay: string;
}
