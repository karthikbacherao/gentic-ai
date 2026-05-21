export type SkillKind = 'system' | 'role' | 'tool';

export type JsonSchema = {
  type: string;
  required?: string[];
  properties?: Record<string, unknown>;
  items?: unknown;
  additionalProperties?: boolean;
  format?: string;
  minimum?: number;
  maximum?: number;
  default?: unknown;
};

export type ToolCallContract = {
  toolName: string;
  allowedTools: string[];
  /** Phase 1 integration op id (Design Spec §11); must match tool registry. */
  integrationOpId?: string;
  descriptionForModel?: string;
  argsSchema: JsonSchema;
  resultSchema?: JsonSchema;
  guardrails?: Record<string, unknown>;
  registration?: {
    timeoutMs?: number;
    retryPolicy?: {
      maxAttempts: number;
      backoffMs: number;
    };
  };
};

export type SkillDefinition = {
  skillKey: string;
  displayName: string;
  version: string;
  type: SkillKind;
  owner: string;
  inputSchema?: JsonSchema;
  outputSchema?: JsonSchema;
  inputSchemaRef?: string;
  outputSchemaRef?: string;
  guardrails?: Record<string, unknown>;
  allowedTools?: string[];
  toolCall?: ToolCallContract;
  agentInstructions: string;
};

export type ResolveSkillInput = {
  skillKey: string;
  enhancementMarkdown?: string;
};

export type ResolvedSkillPackage =
  | {
      type: 'instructions';
      skillKey: string;
      effectiveVersion: string;
      effectiveInstructions: string;
      enhancementMarkdown?: string;
    }
  | {
      type: 'tool_registrations';
      skillKey: string;
      effectiveVersion: string;
      toolCall: ToolCallContract;
      effectiveInstructions: string;
      enhancementMarkdown?: string;
    };

export type ResolvedSkill = SkillDefinition & {
  enhancementMarkdown?: string;
  effectiveInstructions: string;
};
