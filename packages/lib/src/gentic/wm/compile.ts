/**
 * Workflow compile + registry hydration (pulls packaged YAML via registry loaders).
 * Import from `@repo/lib/gentic/wm/compile` in compile/register routes — not from `gentic/wm`
 * control-plane paths, so Next.js does not bundle registry loaders on instance/dispatch APIs.
 */
export { compileWorkflowWithRegistryToolLoop } from './compile-workflow-registry-tools';
export {
  hydrateWmDispatchAgentPayload,
  tryHydrateWmDispatchEnvelopeWithPackagedRegistries,
  type HydratedAgentDispatch,
} from './hydrate-agent-dispatch';
