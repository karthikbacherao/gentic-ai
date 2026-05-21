/**
 * Opaque GCP Secret Manager pointer stored on IntegrationConnection (never plaintext).
 */
export interface IntegrationSecretRef {
  secretResourceName: string;
  secretVersion: string;
}

export interface AddSecretVersionResult {
  /** Full version resource name, e.g. projects/p/secrets/s/versions/3 */
  versionResourceName: string;
  /** Short version id for DB pointer, e.g. "3" */
  versionId: string;
}

/**
 * Phase 1 binding for GCP Secret Manager (Design Spec §1.7, §4).
 * Phase 2+ may add OAuth token stores behind the same interface.
 */
export interface IntegrationCredentialsProvider {
  accessSecret(ref: IntegrationSecretRef): Promise<string>;

  addSecretVersion(
    secretResourceName: string,
    payload: string,
  ): Promise<AddSecretVersionResult>;

  /**
   * Creates a new secret container (no versions). Caller should follow with addSecretVersion.
   */
  createSecret(secretId: string): Promise<{ secretResourceName: string }>;

  /** Optional post-rotation drain: disable an old version without destroy (retention policy). */
  disableSecretVersion?(versionResourceName: string): Promise<void>;
}

export type ValidateIntegrationSecretFn = (
  secretPlaintext: string,
) => Promise<void>;
