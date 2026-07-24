import prisma from '@repo/database';
import { resolveServerVadEnabled } from '@/lib/config/server-vad';
import { buildSystemPromptFromConfig, hasPromptBuilderFields, parsePromptBuilderConfig } from '@/lib/prompts/build-from-config';
import type { AgentSessionPolicy } from '@/lib/websocket/session-policy';
import { normalizeSessionPolicy } from '@/lib/websocket/session-policy';

export type { AgentSessionPolicy, SessionIdleBehavior } from '@/lib/websocket/session-policy';

/** Status text keys for askable-ws widget; values are shown in the status area. */
export interface WidgetStatusTexts {
  clickToSpeak?: string;
  connecting?: string;
  listening?: string;
  speaking?: string;
  connectionTimeout?: string;
  submittingEmail?: string;
  done?: string;
}

/** Widget UI config from agent configuration (color, status texts). */
export interface WidgetUiConfig {
  color?: string;
  statusTexts?: WidgetStatusTexts;
}

/** E-commerce configuration for agent */
export interface ECommerceConfig {
  shopifyUrl?: string;
  enableSearchProducts?: boolean;
  enableAddToCart?: boolean;
  enableBeginCheckout?: boolean;
  // Future: enableCustomerInfo, etc.
}

/** Qualification config for sales handoff (AS-W-2-6): guidelines and questions before transferring to human. */
export interface HandoffQualificationConfig {
  /** Instructions for the AI on when to offer handoff (e.g. high-intent lead). */
  guidelines?: string;
  /** Qualifying questions to ask before handoff (e.g. budget, timeline, product interest). */
  questions?: string[];
  /** Minimum number of answers required before allowing handoff (default: all questions). */
  minAnswers?: number;
}

/** Handoff config for sales handoff (AS-W-2-6 / AS-W-2-6-C): qualification + phone numbers + provider. */
export interface HandoffConfig {
  /** Guidelines and questions for phone agents before transfer. */
  qualificationConfig?: HandoffQualificationConfig;
  /** Phone numbers for sales/support (E.164). First number used until routing ships. */
  handoffPhoneNumbers?: string[];
  /**
   * Telephony stack for website/widget callbacks.
   * Default / auto → Twilio (HANDOFF_DEFAULT_PROVIDER, default twilio).
   * Inbound warm transfer follows the live protocol (Exotel vs Twilio Media Stream).
   */
  telephonyProvider?: 'exotel' | 'twilio' | 'auto';
}

/** AS-WS-2-8: LeadsQual agent config — qualifying questions and guidelines before marking lead as MQL. */
export interface LeadsQualConfig {
  /** Questions to ask to understand lead before marking as MQL. */
  qualifyingQuestions?: string[];
  /** Minimum number of answers required before marking MQL (default: all). */
  minAnswers?: number;
  /** Instructions for the AI on when to mark lead as qualified (e.g. high-intent). */
  guidelines?: string;
}

/** AS-WS-2-8: Optional CRM config for pushing lead and updating status (e.g. to MQL). */
export interface LeadsQualCrmConfig {
  enabled?: boolean;
  /** Webhook or API URL to push lead + qualification results. */
  pushLeadUrl?: string;
  /** URL or identifier for updating lead status. */
  updateStatusUrl?: string;
  /** Status value to set when lead is qualified (e.g. "MQL"). */
  mqlStatusValue?: string;
}

/** AS-WS-2-9: PreSales outcome types. */
export type PresalesOutcomeType = 'schedule_call' | 'transfer_to_agent';

/** AS-WS-2-9: Single pre-sales workflow step (e.g. discovery questions, nurture, objection handling). */
export interface PresalesWorkflowStep {
  /** Step name (e.g. "Discovery questions"). */
  name?: string;
  /** Step type for prompt instructions. */
  type?: 'questions' | 'nurture' | 'objection_handling';
  /** Optional questions or prompts for this step. */
  questions?: string[];
  /** Optional guidelines for the AI. */
  guidelines?: string;
}

/** AS-WS-2-9: Optional config for "schedule call" outcome (e.g. calendar link, webhook). */
export interface PresalesScheduleCallConfig {
  /** Booking URL or calendar link (can be shown to user). */
  bookingUrl?: string;
  /** Webhook URL to notify when call is scheduled (stubbed if no connector). */
  webhookUrl?: string;
  /** Instructions for the AI (e.g. "Offer these time slots"). */
  guidelines?: string;
}

/** AS-WS-2-9: PreSales agent config — workflows and outcomes defined by sales agent at creation. */
export interface PreSalesConfig {
  /** Pre-sales workflow steps (tasks, questions, nurture). */
  workflows?: PresalesWorkflowStep[];
  /** Allowed outcomes: at least one of schedule_call, transfer_to_agent. */
  outcomes?: PresalesOutcomeType[];
  /** Optional config when outcome includes schedule_call. */
  scheduleCallConfig?: PresalesScheduleCallConfig;
  /** When outcome includes transfer_to_agent, reuse handoff config (handoffPhoneNumbers, etc.). */
  transferConfig?: HandoffConfig;
}

/**
 * Voice parameters for Gemini native audio (website and phone).
 * When specified, the resolved voice is deterministic from these settings.
 * Future: add a usecase parameter (e.g. sales, support, lead-gen) to choose the appropriate voice per use case.
 * Future: additional characteristics (e.g. tone, speaking rate, style) may be added here.
 */
export interface VoiceParameters {
  /**
   * If set, an appropriate voice for this gender is chosen (male -> Orus, female -> Aoede, neutral -> Puck).
   * If not set, a gender-neutral voice (Puck) is used so introductions and persona are not gender-specific.
   */
  genderSuggestion?: 'male' | 'female' | 'neutral';
  /**
   * When true, a voice that works well for multiple languages is preferred (e.g. Leda for multilingual).
   * When false or unset, language-based default may apply when no explicit voice is chosen.
   */
  multilingual?: boolean;
  /* Future: usecase (e.g. sales, support, lead-gen) to pick voice; tone, speakingRate, style, etc. */
}

export interface AgentConfig {
  systemPrompt: string;
  languageCode?: string;
  allowedDomains?: string[];
  tenantId: string;
  userId: string;
  /** Website Live API idle / resume / hard-end policy (normalized). */
  sessionPolicy?: AgentSessionPolicy;
  /**
   * Enables server-side VAD in the website WS proxy (`voice-proxy.js`).
   * Defaults to true (controlled by ASKABLE_SERVER_VAD_DEFAULT_ENABLED) and can
   * be explicitly disabled per agent. Server VAD disables Gemini automatic
   * activity detection and emits manual activity markers based on audio RMS.
   */
  serverVadEnabled?: boolean;
  /**
   * When true, enables server-side ONNX noise reduction for activity detection analysis only.
   * Raw audio sent to Gemini remains unmodified.
   */
  serverNREnabled?: boolean;
  /** Optional widget UI (color, status texts) for askable-ws widget. */
  widgetUi?: WidgetUiConfig;
  /** When true, agent is configured to collect lead/customer data (e.g. Leads agents); enables send_collected_data tool on phone/Exotel. */
  collectDataEnabled?: boolean;
  /** When true, enables e-commerce integration features (product search, cart, checkout). */
  enableEcommerce?: boolean;
  /** When true (default when WM is configured), enables workflow start/schedule tools on voice. */
  enableWorkflowTools?: boolean;
  /** E-commerce platform configuration (Shopify, etc.) */
  eCommerce?: ECommerceConfig;
  /** Comma-separated admin emails to receive conversation summary emails for this agent (AS-WS-2-12). When set, summaries are sent to these addresses and BCC to Askable admins from env. */
  summaryEmailRecipients?: string;
  /** When true, enables sales handoff: website agents collect phone and initiate callback; phone agents ask qualifying questions and transfer (AS-W-2-6). */
  enableHandoff?: boolean;
  /** Handoff configuration: qualification guidelines/questions and handoff phone numbers. */
  handoffConfig?: HandoffConfig;
  /** Optional Gemini prebuilt voice name (e.g. Orus, Aoede, Puck). When set, overrides voiceParameters. */
  voiceName?: string;
  /** Voice parameters (gender, multilingual). When set, used to resolve voice if voiceName is not set. */
  voiceParameters?: VoiceParameters;
  /** AS-WS-2-8: LeadsQual config (qualifying questions, guidelines). Present when type is leads-qual. */
  leadsQualConfig?: LeadsQualConfig;
  /** AS-WS-2-8: Optional CRM config for pushing lead and updating status to MQL. */
  leadsQualCrmConfig?: LeadsQualCrmConfig;
  /** AS-WS-2-9: PreSales config (workflows, outcomes). Present when type is presales. */
  preSalesConfig?: PreSalesConfig;
  /** KaaS tenant for session-init KG reads (defaults to {@link tenantId}). */
  knowledgeGraphTenantId?: string;
  /** Knowledge collection scoped for `initial_prompt_context` (P1X-7). */
  knowledgeCollectionId?: string;
  /** KaaS authz principal for KG reads (defaults to {@link userId}); not the widget visitor id. */
  knowledgeGraphUserId?: string;
}

function readOptionalConfigString(
  config: Record<string, unknown>,
  key: string,
): string | undefined {
  const value = config[key];
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function asConfigRecord(value: unknown): Record<string, unknown> | undefined {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return undefined;
}

/** Gemini prebuilt voice names used for resolution from voiceParameters. */
export const VOICES = {
  MALE_FIRM: 'Orus',
  MALE_CASUAL: 'Fenrir',
  FEMALE_BREEZY: 'Aoede',
  FEMALE_FIRM: 'Kore',
  NEUTRAL_EVEN: 'Puck',
  MULTILINGUAL_BEST: 'Leda', // Best for en-IN / Multilingual
} as const;

/**
 * Resolve the Gemini prebuilt voice name from agent config and optional language.
 * Priority: explicit voiceName > voiceParameters (genderSuggestion, multilingual) > language-based default.
 */
export function getResolvedVoiceName(
  config: Pick<AgentConfig, 'voiceName' | 'voiceParameters'> | null | undefined,
  language?: string
): string {
  const explicit = config?.voiceName && String(config.voiceName).trim();
  if (explicit) return explicit;

  const vp = config?.voiceParameters;
  if (vp) {
    const gender = vp.genderSuggestion;
    const multilang = vp.multilingual === true;
    if (multilang && !gender) return VOICES.MULTILINGUAL_BEST;
    if (gender === 'male') return VOICES.MALE_FIRM;
    if (gender === 'female') return VOICES.FEMALE_BREEZY;
    if (gender === 'neutral') return VOICES.NEUTRAL_EVEN;
    if (multilang) return VOICES.MULTILINGUAL_BEST;
    return VOICES.NEUTRAL_EVEN;
  }

  const langCode = (language || '').trim().toLowerCase();
  // Keep en-IN on a multilingual-friendly default voice instead of generic US-like English.
  if (langCode === 'en-in') {
    return VOICES.MULTILINGUAL_BEST;
  }
  return langCode && !langCode.startsWith('en') ? VOICES.FEMALE_BREEZY : VOICES.MALE_FIRM;
}

/** Prisma select for `getAgentConfigBySiteId` — only fields needed to build `AgentConfig` (C1 / AS-PERF-2-5). */
const ASKB_AGENT_CONFIG_SELECT = {
  tenantId: true,
  userId: true,
  type: true,
  configuration: true,
  status: true,
} as const;

/**
 * Get agent configuration by siteId (which maps to tenantId or agentId)
 * @param siteId - Site identifier (can be tenantId or agentId)
 * @returns Agent configuration including system prompt and allowed domains
 *
 * Lookup semantics (keep two round-trips, not one `OR` query): an exact **id** match must win even if
 * that agent is inactive; the tenant fallback only returns **active** agents (latest `updatedAt`).
 * A single `OR` + `orderBy` would break that precedence.
 */
export async function getAgentConfigBySiteId(siteId: string): Promise<AgentConfig | null> {
  try {
    // 1) Prefer lookup by primary key (any status — matches legacy behaviour).
    let agent = await prisma.askbAgent.findUnique({
      where: { id: siteId },
      select: ASKB_AGENT_CONFIG_SELECT,
    });

    // 2) Treat siteId as tenantId: latest active agent only (composite index tenantId+status+updatedAt).
    if (!agent) {
      agent = await prisma.askbAgent.findFirst({
        where: {
          tenantId: siteId,
          status: 'active',
        },
        orderBy: { updatedAt: 'desc' },
        select: ASKB_AGENT_CONFIG_SELECT,
      });
    }

    if (!agent) {
      return null;
    }

    const config = agent.configuration as Record<string, unknown>;

    const hasPromptBuilderFieldsSet = hasPromptBuilderFields(config);

    const builtSystemPrompt = hasPromptBuilderFieldsSet
      ? buildSystemPromptFromConfig(
          parsePromptBuilderConfig(config),
          typeof config?.systemPromptOverride === 'string' ? config.systemPromptOverride : undefined,
        )
      : undefined;

    const systemPrompt =
      (typeof config?.systemPrompt === 'string' && config.systemPrompt.trim()) ||
      (typeof config?.agentPrompt === 'string' && config.agentPrompt.trim()) ||
      (typeof config?.system_instruction === 'string' && config.system_instruction.trim()) ||
      (typeof config?.prompt === 'string' && config.prompt.trim()) ||
      builtSystemPrompt ||
      'You are a helpful AI assistant.';

    // Extract language code from configuration
    // This is used for multilingual phone call agents
    const languageCode =
      readOptionalConfigString(config, 'languageCode') ||
      readOptionalConfigString(config, 'language') ||
      readOptionalConfigString(config, 'lang');

    // Extract allowed domains from configuration or deployment settings
    const deploymentSettings = asConfigRecord(config.deploymentSettings);
    const allowedDomains =
      config?.allowedDomains ||
      deploymentSettings?.allowedDomains ||
      [];

    // Extract widget UI config (color, status texts for askable-ws)
    const rawWidgetUi = asConfigRecord(config.widgetUi);
    const widgetUi = rawWidgetUi
      ? {
          color: typeof rawWidgetUi.color === 'string' ? rawWidgetUi.color : undefined,
          statusTexts: asConfigRecord(rawWidgetUi.statusTexts) as WidgetStatusTexts | undefined,
        }
      : undefined;

    // Website server-side VAD defaults on; canonical or legacy agent config can override it.
    const serverVadEnabled = resolveServerVadEnabled(config);

    // Server-side noise reduction (opt-in)
    const serverNREnabled =
      config?.serverNREnabled === true ||
      config?.serverNrEnabled === true ||
      config?.serverNR === true;

    // Leads/data-collection agents: enable send_collected_data tool on phone/Exotel (incl. leads-qual, presales)
    const agentTypeFromDb = (agent as { type?: string })?.type;
    const agentTypeLower = typeof agentTypeFromDb === 'string'
      ? agentTypeFromDb.trim().toLowerCase()
      : (typeof config?.type === 'string' ? config.type.trim().toLowerCase() : '');
    const collectDataEnabled =
      config?.collectDataEnabled === true ||
      config?.dataCollection === true ||
      agentTypeLower === 'leads' ||
      agentTypeLower === 'leads-qual' ||
      agentTypeLower === 'presales';

    // E-commerce integration: enable e-commerce features if flag is set
    const enableEcommerce = config?.enableEcommerce === true;
    const enableWorkflowTools =
      config?.enableWorkflowTools !== false &&
      Boolean(process.env.WORKFLOW_MANAGER_BASE_URL?.trim());
    const rawECommerce = asConfigRecord(config.eCommerce);
    const eCommerce = rawECommerce
      ? {
          shopifyUrl: typeof rawECommerce.shopifyUrl === 'string' ? rawECommerce.shopifyUrl : undefined,
          enableSearchProducts: rawECommerce.enableSearchProducts === true,
          enableAddToCart: rawECommerce.enableAddToCart === true,
          enableBeginCheckout: rawECommerce.enableBeginCheckout === true,
        }
      : undefined;

    // AS-WS-2-12: agent-level conversation summary email recipients
    const summaryEmailRecipients =
      typeof config?.summaryEmailRecipients === 'string' && config.summaryEmailRecipients.trim()
        ? config.summaryEmailRecipients.trim()
        : undefined;

    // AS-W-2-6 / AS-W-2-6-C: sales handoff (enableHandoff + handoffConfig; agentUx.handoffEnabled maps in APIs)
    const agentUx = asConfigRecord(config.agentUx);
    const enableHandoffFlag =
      config?.enableHandoff === true || agentUx?.handoffEnabled === true;
    const rawHandoff = asConfigRecord(config.handoffConfig);
    const rawHandoffQual = rawHandoff ? asConfigRecord(rawHandoff.qualificationConfig) : undefined;
    const telephonyProviderRaw = rawHandoff?.telephonyProvider;
    const telephonyProvider =
      telephonyProviderRaw === 'exotel' || telephonyProviderRaw === 'twilio' || telephonyProviderRaw === 'auto'
        ? telephonyProviderRaw
        : ('twilio' as const);
    const handoffConfigParsed: HandoffConfig | undefined = rawHandoff
      ? {
          qualificationConfig: rawHandoffQual
            ? {
                guidelines:
                  typeof rawHandoffQual.guidelines === 'string' ? rawHandoffQual.guidelines : undefined,
                questions: Array.isArray(rawHandoffQual.questions)
                  ? rawHandoffQual.questions.filter((q: unknown) => typeof q === 'string')
                  : undefined,
                minAnswers:
                  typeof rawHandoffQual.minAnswers === 'number' ? rawHandoffQual.minAnswers : undefined,
              }
            : undefined,
          handoffPhoneNumbers: Array.isArray(rawHandoff.handoffPhoneNumbers)
            ? rawHandoff.handoffPhoneNumbers.filter((p: unknown) => typeof p === 'string')
            : undefined,
          telephonyProvider,
        }
      : enableHandoffFlag
        ? { telephonyProvider: 'twilio' }
        : undefined;

    // Voice: explicit name or voiceParameters (gender, multilingual); future: more characteristics
    const voice = asConfigRecord(config.voice);
    const voiceName =
      typeof config?.voiceName === 'string' && config.voiceName.trim()
        ? config.voiceName.trim()
        : (voice?.name && typeof voice.name === 'string' && voice.name.trim()
            ? voice.name.trim()
            : undefined);
    const rawVp = asConfigRecord(config.voiceParameters);
    const voiceParameters: VoiceParameters | undefined = rawVp
      ? {
          genderSuggestion:
            rawVp.genderSuggestion === 'male' || rawVp.genderSuggestion === 'female' || rawVp.genderSuggestion === 'neutral'
              ? rawVp.genderSuggestion
              : undefined,
          multilingual: rawVp.multilingual === true ? true : undefined,
        }
      : undefined;

    // AS-WS-2-8: LeadsQual config
    const rawLeadsQual = asConfigRecord(config.leadsQualConfig);
    const leadsQualConfig: LeadsQualConfig | undefined = rawLeadsQual
      ? {
          guidelines: typeof rawLeadsQual.guidelines === 'string' ? rawLeadsQual.guidelines : undefined,
          qualifyingQuestions: Array.isArray(rawLeadsQual.qualifyingQuestions)
            ? rawLeadsQual.qualifyingQuestions.filter((q: unknown) => typeof q === 'string')
            : undefined,
          minAnswers: typeof rawLeadsQual.minAnswers === 'number' ? rawLeadsQual.minAnswers : undefined,
        }
      : undefined;

    const rawCrm = asConfigRecord(config.leadsQualCrmConfig);
    const leadsQualCrmConfig: LeadsQualCrmConfig | undefined = rawCrm
      ? {
          enabled: rawCrm.enabled === true,
          pushLeadUrl: typeof rawCrm.pushLeadUrl === 'string' ? rawCrm.pushLeadUrl.trim() || undefined : undefined,
          updateStatusUrl: typeof rawCrm.updateStatusUrl === 'string' ? rawCrm.updateStatusUrl.trim() || undefined : undefined,
          mqlStatusValue: typeof rawCrm.mqlStatusValue === 'string' ? rawCrm.mqlStatusValue.trim() || undefined : undefined,
        }
      : undefined;

    // AS-WS-2-9: PreSales config (when agent type is presales)
    const rawPresales = asConfigRecord(config.preSalesConfig);
    const preSalesConfig: PreSalesConfig | undefined = rawPresales && agentTypeLower === 'presales'
      ? (() => {
          const outcomes = Array.isArray(rawPresales.outcomes)
            ? (rawPresales.outcomes as unknown[]).filter(
                (o): o is PresalesOutcomeType => o === 'schedule_call' || o === 'transfer_to_agent'
              )
            : undefined;
          const workflows: PresalesWorkflowStep[] | undefined = Array.isArray(rawPresales.workflows)
            ? (rawPresales.workflows as Record<string, unknown>[]).map((w): PresalesWorkflowStep => {
                const stepType: PresalesWorkflowStep['type'] | undefined = w.type === 'questions' || w.type === 'nurture' || w.type === 'objection_handling' ? w.type : undefined;
                return {
                  name: typeof w.name === 'string' ? w.name : undefined,
                  type: stepType,
                  questions: Array.isArray(w.questions) ? (w.questions as unknown[]).filter((q): q is string => typeof q === 'string') : undefined,
                  guidelines: typeof w.guidelines === 'string' ? w.guidelines : undefined,
                };
              })
            : undefined;
          const sched = asConfigRecord(rawPresales.scheduleCallConfig);
          const scheduleCallConfig: PresalesScheduleCallConfig | undefined = sched
            ? {
                bookingUrl: typeof sched.bookingUrl === 'string' ? sched.bookingUrl : undefined,
                webhookUrl: typeof sched.webhookUrl === 'string' ? sched.webhookUrl : undefined,
                guidelines: typeof sched.guidelines === 'string' ? sched.guidelines : undefined,
              }
            : undefined;
          const rawTransfer = asConfigRecord(rawPresales.transferConfig);
          const rawTransferQual = rawTransfer ? asConfigRecord(rawTransfer.qualificationConfig) : undefined;
          const transferConfig: HandoffConfig | undefined = rawTransfer
            ? {
                qualificationConfig: rawTransferQual
                  ? {
                      guidelines:
                        typeof rawTransferQual.guidelines === 'string' ? rawTransferQual.guidelines : undefined,
                      questions: Array.isArray(rawTransferQual.questions)
                        ? rawTransferQual.questions.filter((q: unknown): q is string => typeof q === 'string')
                        : undefined,
                      minAnswers:
                        typeof rawTransferQual.minAnswers === 'number' ? rawTransferQual.minAnswers : undefined,
                    }
                  : undefined,
                handoffPhoneNumbers: Array.isArray(rawTransfer.handoffPhoneNumbers)
                  ? rawTransfer.handoffPhoneNumbers.filter((p: unknown): p is string => typeof p === 'string')
                  : undefined,
              }
            : undefined;
          return { outcomes, workflows, scheduleCallConfig, transferConfig };
        })()
      : undefined;

    const knowledgeGraphTenantId = readOptionalConfigString(config, 'knowledgeGraphTenantId');
    const knowledgeCollectionId = readOptionalConfigString(config, 'knowledgeCollectionId');
    const knowledgeGraphUserId = readOptionalConfigString(config, 'knowledgeGraphUserId');
    const sessionPolicy = normalizeSessionPolicy(config.sessionPolicy);

    const preSalesTransferPhones =
      preSalesConfig?.outcomes?.includes('transfer_to_agent') &&
      (preSalesConfig.transferConfig?.handoffPhoneNumbers?.length ?? 0) > 0;
    const effectiveEnableHandoff = enableHandoffFlag || !!preSalesTransferPhones;
    // Prefer top-level handoffConfig; fall back to PreSales transferConfig phones.
    const effectiveHandoffConfig: HandoffConfig | undefined = (() => {
      if (handoffConfigParsed?.handoffPhoneNumbers?.length) return handoffConfigParsed;
      if (preSalesConfig?.transferConfig?.handoffPhoneNumbers?.length) {
        return {
          ...preSalesConfig.transferConfig,
          telephonyProvider: handoffConfigParsed?.telephonyProvider ?? 'twilio',
        };
      }
      return effectiveEnableHandoff ? handoffConfigParsed : undefined;
    })();

    return {
      systemPrompt,
      languageCode,
      allowedDomains: Array.isArray(allowedDomains) ? allowedDomains : [],
      tenantId: agent.tenantId,
      userId: agent.userId,
      knowledgeGraphTenantId,
      knowledgeCollectionId,
      knowledgeGraphUserId,
      sessionPolicy,
      serverVadEnabled,
      serverNREnabled: serverNREnabled === true,
      widgetUi,
      collectDataEnabled: !!collectDataEnabled,
      enableEcommerce: !!enableEcommerce,
      enableWorkflowTools,
      eCommerce,
      summaryEmailRecipients,
      enableHandoff: !!effectiveEnableHandoff,
      handoffConfig: effectiveEnableHandoff ? effectiveHandoffConfig : undefined,
      voiceName: voiceName || undefined,
      voiceParameters,
      leadsQualConfig: leadsQualConfig ?? undefined,
      leadsQualCrmConfig: leadsQualCrmConfig ?? undefined,
      preSalesConfig: preSalesConfig ?? undefined,
    };
  } catch (error) {
    console.error('[getAgentConfigBySiteId] Error fetching agent config:', error);
    return null;
  }
}

/**
 * Validate origin against allowed domains
 * @param origin - Request origin (e.g., "https://example.com")
 * @param allowedDomains - Array of allowed domain patterns
 * @returns true if origin is allowed
 */
export function validateOrigin(origin: string, allowedDomains: string[]): boolean {
  if (!allowedDomains || allowedDomains.length === 0) {
    // If no domains specified, allow all (for development/testing)
    return true;
  }

  try {
    const originUrl = new URL(origin);
    const originHost = originUrl.hostname.toLowerCase();
    const originHostWithPort = originUrl.port
      ? `${originHost}:${originUrl.port}`
      : originHost;

    return allowedDomains.some((domain) => {
      const domainPattern = domain.toLowerCase().replace(/^https?:\/\//, '');
      
      // Exact match (hostname only or hostname:port)
      if (domainPattern === originHost || domainPattern === originHostWithPort) {
        return true;
      }
      
      // Wildcard subdomain match (e.g., *.example.com)
      if (domainPattern.startsWith('*.')) {
        const baseDomain = domainPattern.slice(2);
        return originHost === baseDomain || originHost.endsWith('.' + baseDomain);
      }
      
      // Subdomain match (e.g., example.com matches www.example.com)
      return originHost === domainPattern || originHost.endsWith('.' + domainPattern);
    });
  } catch (error) {
    console.error('[validateOrigin] Error parsing origin:', error);
    return false;
  }
}

