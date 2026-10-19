/**
 * Flash Live 3.8 tool declaration policy.
 *
 * Gemini 3.8 Live defaults to NON_BLOCKING. Critical write tools stay BLOCKING
 * so the model waits for the tool response before confirming outcomes.
 */

/** Tools that must complete before the model speaks an outcome. */
export const FLASH_LIVE_38_BLOCKING_TOOL_NAMES = new Set([
  'submit_user_email',
  'send_collected_data',
  'transfer_to_agent',
]);

export type LiveFunctionDeclaration = {
  name: string;
  behavior?: 'BLOCKING' | 'NON_BLOCKING';
  [key: string]: unknown;
};

export type LiveToolGroup = {
  functionDeclarations: LiveFunctionDeclaration[];
};

/**
 * Apply 3.8 tool behavior defaults to Live setup tool groups.
 * Critical tools → BLOCKING; all others → NON_BLOCKING.
 */
export function applyFlashLive38ToolBehaviors(
  tools: Array<{ functionDeclarations: unknown[] }> | undefined,
): Array<{ functionDeclarations: LiveFunctionDeclaration[] }> | undefined {
  if (!tools || tools.length === 0) {
    return tools as undefined;
  }

  return tools.map((group) => ({
    functionDeclarations: (group.functionDeclarations || []).map((raw) => {
      const decl = { ...(raw as LiveFunctionDeclaration) };
      const name = typeof decl.name === 'string' ? decl.name : '';
      if (!decl.behavior) {
        decl.behavior = FLASH_LIVE_38_BLOCKING_TOOL_NAMES.has(name)
          ? 'BLOCKING'
          : 'NON_BLOCKING';
      }
      return decl;
    }),
  }));
}
