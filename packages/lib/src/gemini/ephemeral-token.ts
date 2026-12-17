/**
 * Server-only helper: mint short-lived, single-use Gemini Live API ephemeral tokens.
 *
 * Why: browsers must never receive the long-lived `GOOGLE_GENERATIVE_AI_API_KEY`
 * (T12 - "Stop shipping Gemini keys via NEXT_PUBLIC_"). Clients connect to the Live API with
 * the token returned here instead. There is deliberately NO fallback that returns the API key.
 *
 * Request format matches the proven `widget-session` route
 * (`/v1alpha/projects/{project}/locations/global/authTokens:create`).
 */

export type GeminiEphemeralTokenConstraints = {
  /** Live model resource, e.g. `models/gemini-2.0-flash-exp`. Locks the token to this model. */
  model: string;
  /** System prompt embedded server-side so the client cannot read or change it. */
  systemInstruction?: string;
  /** Defaults to `['AUDIO']` when constraints are provided. */
  responseModalities?: string[];
};

export type CreateGeminiEphemeralTokenOptions = {
  /** Defaults to `process.env.GOOGLE_GENERATIVE_AI_API_KEY`. Used only server-side. */
  apiKey?: string;
  /** Defaults to `process.env.GCP_PROJECT_ID`. */
  projectId?: string;
  /** Optional service-account bearer token; defaults to `process.env.GOOGLE_CREDENTIALS`. */
  googleCredentials?: string;
  /** Lock the token to a model / prompt. Omit for an unconstrained single-use token. */
  constraints?: GeminiEphemeralTokenConstraints;
  /** How many Live sessions the token may open. Default 1. */
  uses?: number;
  /** Token lifetime in seconds. When omitted Google's default (30 min) applies. */
  expireInSeconds?: number;
  /** Seconds during which a NEW session may still be started with the token. */
  newSessionExpireInSeconds?: number;
  /** Injectable for tests. */
  fetchImpl?: typeof fetch;
};

/**
 * Flat (non-union) result so it narrows correctly in apps compiled without `strictNullChecks`.
 * `ok: true` => `token` + `expiresIn` are set; `ok: false` => `reason` + `message` are set.
 */
/**
 * Flat (non-union) result so it narrows correctly in apps compiled without `strictNullChecks`.
 * `ok: true` => `token` + `expiresIn` are set; `ok: false` => `reason` + `message` are set.
 */
export type GeminiEphemeralTokenResult = {
  ok: boolean;
  token?: string;
  expiresIn?: number;
  /** `config` = missing server configuration; `upstream` = Google rejected / errored. */
  reason?: 'config' | 'upstream';
  message?: string;
  status?: number;
};

const DEFAULT_EXPIRES_IN_SECONDS = 300;

export async function createGeminiEphemeralToken(
  options: CreateGeminiEphemeralTokenOptions = {},
): Promise<GeminiEphemeralTokenResult> {
  const apiKey = options.apiKey ?? process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  const projectId = options.projectId ?? process.env.GCP_PROJECT_ID;
  const googleCredentials = options.googleCredentials ?? process.env.GOOGLE_CREDENTIALS;
  const doFetch = options.fetchImpl ?? fetch;

  if (!apiKey) {
    return { ok: false, reason: 'config', message: 'GOOGLE_GENERATIVE_AI_API_KEY is not set' };
  }
  if (!projectId) {
    return { ok: false, reason: 'config', message: 'GCP_PROJECT_ID is not set' };
  }

  const config: Record<string, unknown> = { uses: options.uses ?? 1 };

  const now = Date.now();
  if (options.expireInSeconds) {
    config.expireTime = new Date(now + options.expireInSeconds * 1000).toISOString();
  }
  if (options.newSessionExpireInSeconds) {
    config.newSessionExpireTime = new Date(now + options.newSessionExpireInSeconds * 1000).toISOString();
  }

  if (options.constraints) {
    const { model, systemInstruction, responseModalities } = options.constraints;
    config.liveConnectConstraints = {
      model,
      ...(systemInstruction
        ? { system_instruction: { parts: [{ text: systemInstruction }] } }
        : {}),
      generation_config: { response_modalities: responseModalities ?? ['AUDIO'] },
    };
  }

  let response: Response;
  try {
    response = await doFetch(
      `https://generativelanguage.googleapis.com/v1alpha/projects/${projectId}/locations/global/authTokens:create`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${googleCredentials || apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ config }),
      },
    );
  } catch (error) {
    return {
      ok: false,
      reason: 'upstream',
      message: error instanceof Error ? error.message : 'authTokens:create request failed',
    };
  }

  const raw = await response.text();
  if (!response.ok) {
    // Never include the request headers / key in the message; Google's error body is safe to log.
    return {
      ok: false,
      reason: 'upstream',
      status: response.status,
      message: `authTokens:create failed (${response.status}): ${raw.slice(0, 500)}`,
    };
  }

  let data: Record<string, unknown> = {};
  try {
    data = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
  } catch {
    return { ok: false, reason: 'upstream', message: 'authTokens:create returned invalid JSON' };
  }

  const token = (data.token || data.accessToken || data.access_token) as string | undefined;
  if (!token) {
    return { ok: false, reason: 'upstream', message: 'authTokens:create response missing token' };
  }

  const expiresIn = typeof data.expiresIn === 'number' ? data.expiresIn : DEFAULT_EXPIRES_IN_SECONDS;
  return { ok: true, token, expiresIn };
}
