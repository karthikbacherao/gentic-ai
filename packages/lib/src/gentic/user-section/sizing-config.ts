/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module user-section/sizing-config
 *
 * Default token budgets for User Section blocks and System Section sizing reports.
 */

/** Token budget configuration for User Section and its sub-blocks. */
export interface UserSectionSizingConfig {
  userSectionMaxTokens: number;
  tenantRealTimeMaxTokens: number;
  agentKnowledgeMaxTokens: number;
  agentMemMaxTokens: number;
}

/** Token budget configuration for System Section sizing reports. */
export interface SystemPromptSizingConfig {
  systemSectionMaxTokens: number;
  guardrailsMaxTokens: number;
}

/** Phase 1 default User Section budgets (total 4,000 tokens). */
export const DEFAULT_USER_SECTION_SIZING: UserSectionSizingConfig = {
  userSectionMaxTokens: 4_000,
  tenantRealTimeMaxTokens: 800,
  agentKnowledgeMaxTokens: 2_000,
  agentMemMaxTokens: 1_200,
};

/** Phase 1 default System Section report budgets. */
export const DEFAULT_SYSTEM_SIZING: SystemPromptSizingConfig = {
  systemSectionMaxTokens: 5_500,
  guardrailsMaxTokens: 1_500,
};
