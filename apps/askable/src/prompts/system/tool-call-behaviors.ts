import type { AgentPromptContext, PromptSection } from './types';
import { getIndustrySections, getCategorySections } from '../resolvers';

const TOOL_CALL_BEHAVIORS_BASE = `
[TOOL_CALL_BEHAVIORS]

You MUST use tools to fetch or update data instead of guessing. Tools are the
only reliable way to perform actions or retrieve tenant specific information.

Make sure to call tools before confirming outcomes of the tool
call. For instance, call the tool to submit the user email before
terminating the interaction or before using leading statements which may
prompt the user to terminate the interaction (e.g. "Thanks. I'll add you to
our email list"). Use alternatives like: "Kindly hold on while I add you to
our email list...".

When to call tools:
{{+WHEN_TO_CALL_TOOLS+}}

How to call tools:
{{+HOW_TO_CALL_TOOLS+}}

Domain specific behaviors:
{{+INDUSTRY_TOOL_BEHAVIORS+}}
{{+CATEGORY_TOOL_BEHAVIORS+}}
{{+DOMAIN_TOOL_BEHAVIORS_FALLBACK+}}

Safety and limits:
{{+TOOL_SAFETY_RULES+}}
`.trim();

const TOOL_WHEN_TO_CALL = `
- Call tools whenever you need up to date product, order, booking, property,
  account, or policy information that is not already present in the provided
  context.
- Call tools before making any change that affects user data, orders,
  bookings, or financial information.
- Prefer a single well structured tool call over multiple small ones when it
  does not hurt clarity or safety.
`.trim();

const TOOL_HOW_TO_CALL = `
- Provide minimal, precise arguments. Do not include unrelated context or
  commentary in tool inputs.
- Use stable identifiers (such as ids or reference numbers) when they are
  available instead of fuzzy natural language descriptions.
- Do not send secrets, credentials, or internal configuration values to tools
  unless explicitly allowed by the tool description.
`.trim();

const TOOL_DOMAIN_FALLBACK = `
- When no specific domain tools are configured, use only the tools that are
  described in the tool list for this agent and never invent new tool
  capabilities.
`.trim();

const TOOL_SAFETY_RULES = `
- Never call tools that would make destructive or irreversible changes without
  explicit confirmation from the user.
- If a tool fails or returns inconsistent data, explain the situation briefly
  and either retry safely or ask the user for an alternative path.
- Do not simulate tool calls or fabricate tool results; only describe outcomes
  that actually come from tools or the given context.
`.trim();

function buildIndustryToolBehaviors(context: AgentPromptContext): string {
  const industrySections = getIndustrySections(context);
  if (industrySections) return industrySections.toolCallBehaviors;
  return '';
}

function buildCategoryToolBehaviors(context: AgentPromptContext): string {
  const categorySections = getCategorySections(context);
  if (categorySections) return categorySections.toolCallBehaviors;
  return '';
}

function buildDomainToolBehaviorsFallback(context: AgentPromptContext): string {
  const industrySections = getIndustrySections(context);
  const categorySections = getCategorySections(context);
  if (industrySections || categorySections) return '';
  return TOOL_DOMAIN_FALLBACK;
}

export function buildToolCallBehaviors(
  context: AgentPromptContext,
): PromptSection {
  const industryTool = buildIndustryToolBehaviors(context);
  const categoryTool = buildCategoryToolBehaviors(context);
  const fallback = buildDomainToolBehaviorsFallback(context);

  const content = TOOL_CALL_BEHAVIORS_BASE
    .replace('{{+WHEN_TO_CALL_TOOLS+}}', TOOL_WHEN_TO_CALL)
    .replace('{{+HOW_TO_CALL_TOOLS+}}', TOOL_HOW_TO_CALL)
    .replace('{{+INDUSTRY_TOOL_BEHAVIORS+}}', industryTool)
    .replace('{{+CATEGORY_TOOL_BEHAVIORS+}}', categoryTool)
    .replace('{{+DOMAIN_TOOL_BEHAVIORS_FALLBACK+}}', fallback)
    .replace('{{+TOOL_SAFETY_RULES+}}', TOOL_SAFETY_RULES);

  return {
    sectionId: 'tool_call_behaviors',
    content,
  };
}

