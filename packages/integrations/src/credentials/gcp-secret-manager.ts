/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module integrations/credentials/gcp-secret-manager
 *
 * Phase 1 GCP Secret Manager adapter for tenant integration credentials.
 * Secret material never persists in application tables—only resource
 * names and version pointers (Design Spec §4).
 */

import { SecretManagerServiceClient } from '@google-cloud/secret-manager';

import { IntegrationSecretAccessError } from './errors.js';
import type {
  AddSecretVersionResult,
  IntegrationCredentialsProvider,
  IntegrationSecretRef,
} from './types.js';

const ENV_INTEGRATION_GCP_PROJECT_ID = `INTEGRATION_GCP_PROJECT_ID`;
const ENV_GCP_PROJECT_ID = `GCP_PROJECT_ID`;
const ENV_GOOGLE_CLOUD_PROJECT = `GOOGLE_CLOUD_PROJECT`;

const DEFAULT_SECRET_VERSION_ALIAS = `latest`;
const VERSION_PATH_SUFFIX_PATTERN = /\/versions\/.*$/;
const VERSION_ID_CAPTURE_PATTERN = /\/versions\/([^/]+)$/;

const ERR_PROJECT_ID_REQUIRED =
  `GCP project id is required (` +
  `${ENV_INTEGRATION_GCP_PROJECT_ID} or ${ENV_GCP_PROJECT_ID}).`;
const ERR_EMPTY_PAYLOAD_PREFIX = `Empty secret payload for `;
const ERR_NO_VERSION_NAME = `addSecretVersion returned no version name`;
const ERR_NO_SECRET_NAME = `createSecret returned no resource name`;

const OP_ACCESS_SECRET_VERSION = `accessSecretVersion`;
const OP_ADD_SECRET_VERSION = `addSecretVersion`;
const OP_CREATE_SECRET = `createSecret`;
const OP_DISABLE_SECRET_VERSION = `disableSecretVersion`;

const PROJECTS_PREFIX = `projects/`;
const SECRETS_VERSIONS_PREFIX = `/versions/`;
const UTF8_ENCODING = `utf8` as const;

export type GcpSecretManagerClient = Pick<
  SecretManagerServiceClient,
  | 'accessSecretVersion'
  | 'addSecretVersion'
  | 'createSecret'
  | 'disableSecretVersion'
>;

export interface GcpSecretManagerCredentialsProviderOptions {
  projectId?: string;
  client?: GcpSecretManagerClient;
}

/**
 * Resolves the GCP project id from explicit options or standard env vars.
 *
 * @param explicit - Optional override (constructor / factory).
 * @returns Trimmed project id string.
 *
 * Invariants:
 *
 * - Throws {@link IntegrationSecretAccessError} when no non-empty value is
 *   found; callers must not proceed to Secret Manager without a project.
 */
function resolveProjectId(explicit?: string): string {
  const fromEnv =
    explicit ??
    process.env[ENV_INTEGRATION_GCP_PROJECT_ID] ??
    process.env[ENV_GCP_PROJECT_ID] ??
    process.env[ENV_GOOGLE_CLOUD_PROJECT];
  if (!fromEnv?.trim()) {
    throw new IntegrationSecretAccessError(ERR_PROJECT_ID_REQUIRED);
  }
  return fromEnv.trim();
}

/**
 * Strips an existing `/versions/...` suffix from a secret resource name.
 *
 * @param secretResourceName - Full or partial SM resource path.
 * @returns Parent secret resource (`projects/.../secrets/...`).
 */
function stripVersionSuffix(secretResourceName: string): string {
  return secretResourceName.replace(VERSION_PATH_SUFFIX_PATTERN, ``);
}

/**
 * Builds `projects/.../secrets/.../versions/{version}` for AccessSecretVersion.
 *
 * @param secretResourceName - Parent secret resource name.
 * @param secretVersion - Version id or `latest`.
 * @returns Full version resource name accepted by the GCP API.
 *
 * Invariants:
 *
 * - Empty or whitespace `secretVersion` resolves to `versions/latest`.
 * - If `secretVersion` is already a full resource path, it is returned as-is.
 */
export function buildSecretVersionResourceName(
  secretResourceName: string,
  secretVersion: string,
): string {

  const base = stripVersionSuffix(secretResourceName);
  const version = secretVersion.trim() || DEFAULT_SECRET_VERSION_ALIAS;

  /* eslint-disable no-nested-ternary */
  if (version === DEFAULT_SECRET_VERSION_ALIAS) {
    return `${base}${SECRETS_VERSIONS_PREFIX}${DEFAULT_SECRET_VERSION_ALIAS}`;
  }

  /* eslint-enable no-nested-ternary */
  if (version.startsWith(PROJECTS_PREFIX)) {
    return version;
  }

  return `${base}${SECRETS_VERSIONS_PREFIX}${version}`;
}

/**
 * Extracts the trailing version segment from a version resource name.
 *
 * @param versionResourceName - e.g. `projects/p/secrets/s/versions/7`.
 * @returns Short version id (e.g. `7`) or the input when no match.
 */
export function parseVersionIdFromResourceName(
  versionResourceName: string,
): string {
  const match = versionResourceName.match(VERSION_ID_CAPTURE_PATTERN);
  return match?.[1] ?? versionResourceName;
}

/**
 * Decodes Secret Manager payload bytes to a UTF-8 string.
 *
 * @param data - Raw payload from `accessSecretVersion`.
 * @returns Plaintext secret material (ephemeral; do not log).
 */
function decodeSecretPayload(data: string | Uint8Array): string {
  if (typeof data === `string`) {
    return data;
  }
  return Buffer.from(data).toString(UTF8_ENCODING);
}

/**
 * Re-throws {@link IntegrationSecretAccessError}; wraps unknown errors.
 *
 * @param operation - GCP RPC label for error messages.
 * @param err - Caught value.
 *
 * Invariants:
 *
 * - Never swallows {@link IntegrationSecretAccessError} from inner helpers.
 */
function rethrowAsSecretAccessError(
  operation: string,
  err: unknown,
): never {

  if (err instanceof IntegrationSecretAccessError) {
    throw err;
  }

  const message = err instanceof Error ? err.message : String(err);
  throw new IntegrationSecretAccessError(
    `${operation} failed: ${message}`,
  );
}

/**
 * GCP Secret Manager implementation of {@link IntegrationCredentialsProvider}.
 *
 * Invariants:
 *
 * - Uses Application Default Credentials or an injected client (tests).
 * - Never logs returned secret plaintext.
 */
export class GcpSecretManagerCredentialsProvider
  implements IntegrationCredentialsProvider
{

  private readonly projectId: string;
  private readonly client: GcpSecretManagerClient;

  /**
   * @param options - Optional project id override and SM client (tests).
   *
   * Invariants:
   *
   * - `projectId` is resolved at construction; missing config fails fast.
   */
  constructor(
    options?: Partial<GcpSecretManagerCredentialsProviderOptions>,
  ) {

    this.projectId = resolveProjectId(options?.projectId);
    this.client = options?.client ?? new SecretManagerServiceClient();

  }

  /**
   * Reads one secret version from GCP Secret Manager.
   *
   * @param ref - Opaque DB pointer (`secretResourceName` + `secretVersion`).
   * @returns UTF-8 secret plaintext (caller must not persist or log).
   *
   * Invariants:
   *
   * - Throws when the API returns an empty payload.
   */
  async accessSecret(ref: IntegrationSecretRef): Promise<string> {

    const name = buildSecretVersionResourceName(
      ref.secretResourceName,
      ref.secretVersion,
    );

    try {
      const [response] = await this.client.accessSecretVersion({ name });
      const data = response.payload?.data;
      if (!data) {
        throw new IntegrationSecretAccessError(
          `${ERR_EMPTY_PAYLOAD_PREFIX}${name}`,
        );
      }
      return decodeSecretPayload(data);
    } catch (err) {
      rethrowAsSecretAccessError(OP_ACCESS_SECRET_VERSION, err);
    }
  }

  /**
   * Appends a new secret version (rotation / initial save).
   *
   * @param secretResourceName - Parent secret resource (no `/versions/…`).
   * @param payload - Plaintext material to store (TLS-in only at Admin).
   * @returns Full and short version identifiers for DB pointer update.
   *
   * Invariants:
   *
   * - Parent path is normalized via {@link stripVersionSuffix}.
   */
  async addSecretVersion(
    secretResourceName: string,
    payload: string,
  ): Promise<AddSecretVersionResult> {

    const parent = stripVersionSuffix(secretResourceName);

    try {

      const [version] = await this.client.addSecretVersion({
        parent,
        payload: { data: Buffer.from(payload, UTF8_ENCODING) },
      });

      const versionResourceName = version.name;
      if (!versionResourceName) {
        throw new IntegrationSecretAccessError(ERR_NO_VERSION_NAME);
      }

      return {
        versionResourceName,
        versionId: parseVersionIdFromResourceName(versionResourceName),
      };

    } catch (err) {
      rethrowAsSecretAccessError(OP_ADD_SECRET_VERSION, err);
    }
  }

  /**
   * Creates an empty secret container before the first `addSecretVersion`.
   *
   * @param secretId - GCP secret id segment (not full resource name).
   * @returns Parent `secretResourceName` for subsequent version writes.
   */
  async createSecret(
    secretId: string,
  ): Promise<{ secretResourceName: string }> {

    const parent = `${PROJECTS_PREFIX}${this.projectId}`;

    try {
      const [secret] = await this.client.createSecret({
        parent,
        secretId,
        secret: { replication: { automatic: {} } },
      });

      if (!secret.name) {
        throw new IntegrationSecretAccessError(ERR_NO_SECRET_NAME);
      }

      return { secretResourceName: secret.name };

    } catch (err) {
      rethrowAsSecretAccessError(OP_CREATE_SECRET, err);
    }
  }

  /**
   * Disables a secret version after rotation drain (retention; not destroy).
   *
   * @param versionResourceName - Full version resource path.
   *
   * Invariants:
   *
   * - Does not delete material; aligns with soft-delete retention policy.
   */
  async disableSecretVersion(versionResourceName: string): Promise<void> {
    try {
      /*
       * This is a no-op in GCP Secret Manager.
       */
      await this.client.disableSecretVersion({
        name: versionResourceName,
      });
    } catch (err) {
      rethrowAsSecretAccessError(OP_DISABLE_SECRET_VERSION, err);
    }
  }
}

/**
 * Factory for {@link GcpSecretManagerCredentialsProvider}.
 *
 * @param options - Optional project id and client override.
 */
export function createGcpSecretManagerCredentialsProvider(
  options?: Partial<GcpSecretManagerCredentialsProviderOptions>,
): GcpSecretManagerCredentialsProvider {
  return new GcpSecretManagerCredentialsProvider(options);
}
