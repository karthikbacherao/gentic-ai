/** Build a runtime system prompt from tenant agent configuration. */
export function buildAgentSystemPrompt(
  agentName: string,
  configuration: Record<string, unknown> | null,
): string {
  const config = configuration && typeof configuration === 'object' ? configuration : {};
  const parts: string[] = [`You are "${agentName}", an AI agent on the Gentic operator platform.`];

  const direct =
    (typeof config.systemPrompt === 'string' && config.systemPrompt.trim()) ||
    (typeof config.instructions === 'string' && config.instructions.trim()) ||
    (typeof config.description === 'string' && config.description.trim()) ||
    (typeof config.usageExplanation === 'string' && config.usageExplanation.trim());

  if (direct) {
    parts.push(direct.trim());
  }

  parts.push('Answer concisely and helpfully. If you lack tenant-specific data, say so clearly.');
  return parts.join('\n\n');
}
