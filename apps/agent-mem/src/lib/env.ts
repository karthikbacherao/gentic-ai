import { z } from 'zod';

const envSchema = z.object({
  REDIS_URL: z.string().url(),
  AGENT_MEM_API_TOKEN: z.string().min(8),
  AGENT_MEM_FIXED_TENANT_ID: z.string().min(1).optional(),
  /** Comma-separated `mem:*` vocabulary; omit or leave empty → `mem:*` (full access for this deployment token). */
  AGENT_MEM_ALLOWED_SCOPES: z.string().optional(),
  /** When set, accepts **`Bearer <jwt>`** HS256 tokens from registry-style issuers alongside **`AGENT_MEM_API_TOKEN`**. */
  AGENT_MEM_JWT_HS256_SECRET: z.string().min(16).optional(),
  /** Optional JWT `iss` binding when HS256 bearer mode is enabled. */
  AGENT_MEM_JWT_ISSUER: z.string().min(1).optional(),
  /** Optional JWT `aud` binding when HS256 bearer mode is enabled. */
  AGENT_MEM_JWT_AUDIENCE: z.string().min(1).optional(),
  /** When set, **`POST …/mem/sweep/recency-decay`** also accepts **`Authorization: Bearer <this>`** (+ **`X-Tenant-Id`**) without **`mem:sweep`** on the deployment API token — for cron/job runners only. */
  AGENT_MEM_SWEEP_CRON_SECRET: z.string().min(16).optional(),
  /** Scope granted by **`AGENT_MEM_SWEEP_CRON_SECRET`** auth: **`mem:sweep`** (default) or **`mem:*`**. */
  AGENT_MEM_SWEEP_CRON_SCOPE: z.enum(['mem:sweep', 'mem:*']).optional(),
  /** Optional centralized embedding provider endpoint (POST JSON `{text,dims}` => `{embedding:number[]}`). */
  AGENT_MEM_EMBEDDING_PROVIDER_URL: z.string().url().optional(),
  /** Optional Bearer token for embedding provider endpoint. */
  AGENT_MEM_EMBEDDING_PROVIDER_BEARER: z.string().min(1).optional(),
  /** Embedding provider timeout in ms (clamped at callsite). */
  AGENT_MEM_EMBEDDING_TIMEOUT_MS: z.string().optional(),
  /** Optional centralized LLM for mem workflow triggers (`processor: 'llm'`). POST JSON per `workflow-llm-provider`. */
  AGENT_MEM_WORKFLOW_LLM_PROVIDER_URL: z.string().url().optional(),
  AGENT_MEM_WORKFLOW_LLM_PROVIDER_BEARER: z.string().min(1).optional(),
  AGENT_MEM_WORKFLOW_LLM_TIMEOUT_MS: z.string().optional(),
});

export type AgentMemEnv = z.infer<typeof envSchema> & {
  /** When true, validates **`MemNode.spaceName`** against **`/cms/agent-mem-spaces`**. */
  enforceSpaceAllowlist: boolean;
};

function envTruthyBool(raw: string | undefined): boolean {
  if (raw === undefined || raw.trim() === '') return false;
  const s = raw.trim().toLowerCase();
  return ['1', 'true', 'yes', 'on'].includes(s);
}

export function parseAgentMemEnv(): AgentMemEnv {
  const r = envSchema.safeParse({
    REDIS_URL: process.env.REDIS_URL,
    AGENT_MEM_API_TOKEN: process.env.AGENT_MEM_API_TOKEN,
    AGENT_MEM_FIXED_TENANT_ID: process.env.AGENT_MEM_FIXED_TENANT_ID || undefined,
    AGENT_MEM_ALLOWED_SCOPES: process.env.AGENT_MEM_ALLOWED_SCOPES?.trim() || undefined,
    AGENT_MEM_JWT_HS256_SECRET: process.env.AGENT_MEM_JWT_HS256_SECRET?.trim() || undefined,
    AGENT_MEM_JWT_ISSUER: process.env.AGENT_MEM_JWT_ISSUER?.trim() || undefined,
    AGENT_MEM_JWT_AUDIENCE: process.env.AGENT_MEM_JWT_AUDIENCE?.trim() || undefined,
    AGENT_MEM_SWEEP_CRON_SECRET: process.env.AGENT_MEM_SWEEP_CRON_SECRET?.trim() || undefined,
    AGENT_MEM_SWEEP_CRON_SCOPE: process.env.AGENT_MEM_SWEEP_CRON_SCOPE?.trim() || undefined,
    AGENT_MEM_EMBEDDING_PROVIDER_URL: process.env.AGENT_MEM_EMBEDDING_PROVIDER_URL?.trim() || undefined,
    AGENT_MEM_EMBEDDING_PROVIDER_BEARER: process.env.AGENT_MEM_EMBEDDING_PROVIDER_BEARER?.trim() || undefined,
    AGENT_MEM_EMBEDDING_TIMEOUT_MS: process.env.AGENT_MEM_EMBEDDING_TIMEOUT_MS?.trim() || undefined,
    AGENT_MEM_WORKFLOW_LLM_PROVIDER_URL:
      process.env.AGENT_MEM_WORKFLOW_LLM_PROVIDER_URL?.trim() || undefined,
    AGENT_MEM_WORKFLOW_LLM_PROVIDER_BEARER:
      process.env.AGENT_MEM_WORKFLOW_LLM_PROVIDER_BEARER?.trim() || undefined,
    AGENT_MEM_WORKFLOW_LLM_TIMEOUT_MS:
      process.env.AGENT_MEM_WORKFLOW_LLM_TIMEOUT_MS?.trim() || undefined,
  });
  if (!r.success) {
    throw new Error(`agent-mem: invalid env — ${r.error.message}`);
  }
  return {
    ...r.data,
    enforceSpaceAllowlist: envTruthyBool(process.env.AGENT_MEM_ENFORCE_SPACE_ALLOWLIST),
  };
}
