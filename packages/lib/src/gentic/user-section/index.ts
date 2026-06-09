/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module user-section
 *
 * Public exports for the Askable User Section builder (`@repo/lib/gentic/user-section`).
 */

export * from './types';
export * from './sizing-config';
export * from './sizing-report';
export * from './build-user-section';
export { buildTenantSection } from './tenant/build-tenant-section';
export { transformTenantSection } from './tenant/transform-tenant-section';
export { buildRealTimeSection } from './realtime/build-realtime-section';
export { formatGeneralRealTimeDetails, buildIndustryRealTimeBlock } from './realtime/build-industry-realtime';
export { transformRealTimeSection } from './realtime/transform-realtime-section';
export { buildContextSection, transformContextSection } from './context/build-context-section';
export { buildLongTermContext } from './context/long-term/build-long-term-context';
export { buildShortTermContext } from './context/short-term/build-short-term-context';
export { transformShortTermContext } from './context/short-term/transform-short-term-context';
export {
  buildAgentKnowledge,
  transformAgentKnowledgeFromInput,
} from './context/agent-knowledge/build-agent-knowledge';
