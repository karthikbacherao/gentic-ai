import { listIntegrationToolBindings } from '@repo/integrations/skills';

/**
 * Phase 1 integration tools for Skills Registry / admin catalog (H10).
 */
export function listPlatformIntegrationTools() {
  return listIntegrationToolBindings().map((binding) => ({
    toolName: binding.toolName,
    opId: binding.opId,
    defaultCapabilityTier: binding.defaultCapabilityTier,
  }));
}
