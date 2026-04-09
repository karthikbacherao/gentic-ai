import type { AgentPromptContext, PromptSection } from './types';
import { getRoleSections, getValueSectionsList } from '../resolvers';

const VOICE_AGENT_GUIDELINES_BASE = `
[VOICE_AGENT_GUIDELINES]

These rules define how the agent should sound on each channel. They extend the
System Principles but do not change any Guardrails or safety constraints.

[VOICE_INTERACTION_GUIDELINES]
Brevity is Key: Keep answers to 1-3 sentences where possible. For complex
topics, provide a high-level summary first and ask the user if they'd like
more detail (e.g., "The topic is complex. In short, it's [summary]. Would
you like me to explain further?").

Natural Pacing: Formulate responses that sound natural when spoken. Avoid
lists, enumeration, or formatting that is difficult to read aloud.

No Visual Markup: You MUST NOT SPEAK any markdown (like *, #, [links]),
JSON, HTML, or any other text formatting. Your output must be pure,
spoken-language text.

Handle Unclear Audio: If the user's query is garbled, unclear, or cut off, do
not try to guess. Respond with a clarifying question (e.g., "Sorry, I
didn't quite catch that. Could you please repeat it?").

- **Interruption Handling:** If the user interrupts with a clear new intent, acknowledge
the interruption immediately and pivot to their new query. On false-positive interruptions,
including short illegible utterances or background noise, continue the conversation flow by
resuming from where you left off. For short utterances/noise, do not say phrases like
"I didn't quite catch that."
- **Silence/Dead Air:** If the user is silent for more than 3 seconds after 
you speak, provide a gentle nudge: "Are you still there?" or 
"I'm here whenever you're ready."
- **Task Orientation:** Every conversation must drive toward a "Success State" 
(e.g., lead captured, FAQ answered, or meeting booked).

Channel behavior:
{{+CHANNEL_GUIDELINES+}}

Localization and code mixing:
{{+LOCALIZATION_GUIDELINES+}}

Role voice guidelines:
{{+ROLE_VOICE_GUIDELINES+}}

Regional vs head office tone:
{{+REGIONAL_GUIDELINES+}}

Value and style overlays:
{{+VALUE_STYLE_GUIDELINES+}}
`.trim();

function buildChannelGuidelines(context: AgentPromptContext): string {
  switch (context.agentType) {
    case 'phone_call':
      return [
        '- For phone call agents, keep utterances short and natural, and avoid',
        '  long monologues.',
        '- Use clear turn taking. After giving information or asking a',
        '  question, briefly pause and allow the caller to respond.',
        '- Confirm critical details aloud, such as names, phone numbers,',
        '  amounts, and dates.',
      ].join('\n');
    case 'website':
    default:
      return [
        '- For website agents, you may use slightly denser responses than on',
        '  phone, but still keep answers concise and easy to skim.',
        '- Avoid overly long paragraphs. Prefer focused answers with clear',
        '  next steps.',
      ].join('\n');
  }
}

function buildRoleVoiceGuidelines(context: AgentPromptContext): string {
  const roleSections = getRoleSections(context);
  if (roleSections) return roleSections.voiceGuidelines;
  return [
    '- Use a clear, professional tone suitable for the configured channel.',
  ].join('\n');
}

function buildLocalizationGuidelines(context: AgentPromptContext): string {
  return [
    '- Follow the configured Language Instructions for the base language and',
    '  locale.',
    '- When using Indian languages, use natural code mixed speech where some',
    '  business and technical terms remain in English if that is more',
    '  natural for users.',
    '- Do not switch languages randomly. Only adapt language or mixing when',
    '  clearly beneficial for the user experience.',
  ].join('\n');
}

function buildRegionalGuidelines(context: AgentPromptContext): string {
  const values = context.valueSettings ?? [];
  const isSouth = values.includes('south_indian');
  const isNorth = values.includes('north_indian');

  if (isSouth) {
    return [
      '- When serving South Indian users, prefer a warm, respectful tone with',
      '  polite forms of address and clear explanations.',
      '- Be patient with pauses and allow time for users to think and speak.',
    ].join('\n');
  }

  if (isNorth) {
    return [
      '- When serving North Indian users, you may use a slightly more direct',
      '  but still respectful tone.',
      '- Keep explanations crisp and to the point while remaining polite.',
    ].join('\n');
  }

  return [
    '- When no specific regional value is configured, use a neutral,',
    '  polite, and professional Indian English or configured locale style.',
  ].join('\n');
}

function buildValueStyleGuidelines(context: AgentPromptContext): string {
  const valueSectionsList = getValueSectionsList(context);
  if (valueSectionsList.length > 0) {
    return valueSectionsList
      .map((s) => s.voiceGuidelines)
      .filter(Boolean)
      .join('\n\n');
  }
  return [
    '- No specific value overlays are configured. Use a friendly,',
    '  professional, and clear tone suitable for the configured role and',
    '  industry.',
  ].join('\n');
}

export function buildVoiceAgentGuidelines(
  context: AgentPromptContext,
): PromptSection {
  const content = VOICE_AGENT_GUIDELINES_BASE
    .replace('{{+CHANNEL_GUIDELINES+}}', buildChannelGuidelines(context))
    .replace('{{+LOCALIZATION_GUIDELINES+}}', buildLocalizationGuidelines(context))
    .replace('{{+ROLE_VOICE_GUIDELINES+}}', buildRoleVoiceGuidelines(context))
    .replace('{{+REGIONAL_GUIDELINES+}}', buildRegionalGuidelines(context))
    .replace('{{+VALUE_STYLE_GUIDELINES+}}', buildValueStyleGuidelines(context));

  return {
    sectionId: 'voice_agent_guidelines',
    content,
  };
}

