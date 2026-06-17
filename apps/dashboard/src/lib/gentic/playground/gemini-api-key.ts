/** Resolve Gemini API key for playground chat (matches Workflow Manager precedence). */
export function getPlaygroundGeminiApiKey(): string | undefined {
  const candidates = [
    process.env.WORKFLOW_MANAGER_GEMINI_API_KEY,
    process.env.GEMINI_API_KEY,
    process.env.GOOGLE_GENERATIVE_AI_API_KEY,
    process.env.GOOGLE_API_KEY,
  ];
  for (const c of candidates) {
    const t = c?.trim();
    if (t) return t;
  }
  return undefined;
}

export function getPlaygroundGeminiModel(): string {
  const m = process.env.WORKFLOW_MANAGER_COMPILER_MODEL?.trim();
  return m && m.length > 0 ? m : 'gemini-2.0-flash';
}
