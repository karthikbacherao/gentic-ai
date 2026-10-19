/**
 * Known AI agent / crawler User-Agent tokens for allowlisting and robots.txt.
 * Keep in sync with docs/seo-operations-runbook.md crawler list.
 */
export const AI_AGENT_USER_AGENTS = [
  'ChatGPT-User',
  'GPTBot',
  'ClaudeBot',
  'anthropic-ai',
  'Claude-Web',
  'Google-Extended',
  'Googlebot',
  'GoogleOther',
  'DeepSeekBot',
  'PerplexityBot',
  'Amazonbot',
  'Bytespider',
  'CCBot',
  'meta-externalagent',
  'FacebookBot',
  'Applebot-Extended',
  'cohere-ai',
  'YouBot',
  'ora-agent',
  'Ora-Agent',
  'Diffbot',
  'ImagesiftBot',
] as const;

export function isAiAgentUserAgent(userAgent: string | null): boolean {
  if (!userAgent) return false;
  const ua = userAgent.toLowerCase();
  return AI_AGENT_USER_AGENTS.some((token) => ua.includes(token.toLowerCase()));
}
