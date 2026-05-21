import { SecretManagerServiceClient } from '@google-cloud/secret-manager';

import { IntegrationSecretAccessError } from './errors.js';
import type {
  AddSecretVersionResult,
  IntegrationCredentialsProvider,
  IntegrationSecretRef,
} from './types.js';

export type GcpSecretManagerClient = Pick<
  SecretManagerServiceClient,
  'accessSecretVersion' | 'addSecretVersion' | 'createSecret' | 'disableSecretVersion'
>;

export interface GcpSecretManagerCredentialsProviderOptions {
  projectId: string;
  client?: GcpSecretManagerClient;
}

function resolveProjectId(explicit?: string): string {
  const fromEnv =
    explicit ??
    process.env.INTEGRATION_GCP_PROJECT_ID ??
    process.env.GCP_PROJECT_ID ??
    process.env.GOOGLE_CLOUD_PROJECT;
  if (!fromEnv?.trim()) {
    throw new IntegrationSecretAccessError(
      'GCP project id is required (INTEGRATION_GCP_PROJECT_ID or GCP_PROJECT_ID).',
    );
  }
  return fromEnv.trim();
}

/** Builds `projects/.../secrets/.../versions/{version}` for AccessSecretVersion. */
export function buildSecretVersionResourceName(
  secretResourceName: string,
  secretVersion: string,
): string {
  const base = secretResourceName.replace(/\/versions\/.*$/, '');
  const version = secretVersion.trim() || 'latest';
  if (version === 'latest') {
    return `${base}/versions/latest`;
  }
  if (version.startsWith('projects/')) {
    return version;
  }
  return `${base}/versions/${version}`;
}

export function parseVersionIdFromResourceName(versionResourceName: string): string {
  const match = versionResourceName.match(/\/versions\/([^/]+)$/);
  return match?.[1] ?? versionResourceName;
}

export class GcpSecretManagerCredentialsProvider implements IntegrationCredentialsProvider {
  private readonly projectId: string;
  private readonly client: GcpSecretManagerClient;

  constructor(options?: Partial<GcpSecretManagerCredentialsProviderOptions>) {
    this.projectId = resolveProjectId(options?.projectId);
    this.client = options?.client ?? new SecretManagerServiceClient();
  }

  async accessSecret(ref: IntegrationSecretRef): Promise<string> {
    const name = buildSecretVersionResourceName(ref.secretResourceName, ref.secretVersion);
    try {
      const [response] = await this.client.accessSecretVersion({ name });
      const data = response.payload?.data;
      if (!data) {
        throw new IntegrationSecretAccessError(`Empty secret payload for ${name}`);
      }
      return typeof data === 'string' ? data : Buffer.from(data).toString('utf8');
    } catch (err) {
      if (err instanceof IntegrationSecretAccessError) {
        throw err;
      }
      const message = err instanceof Error ? err.message : String(err);
      throw new IntegrationSecretAccessError(`accessSecretVersion failed: ${message}`);
    }
  }

  async addSecretVersion(
    secretResourceName: string,
    payload: string,
  ): Promise<AddSecretVersionResult> {
    const parent = secretResourceName.replace(/\/versions\/.*$/, '');
    try {
      const [version] = await this.client.addSecretVersion({
        parent,
        payload: { data: Buffer.from(payload, 'utf8') },
      });
      const versionResourceName = version.name;
      if (!versionResourceName) {
        throw new IntegrationSecretAccessError('addSecretVersion returned no version name');
      }
      return {
        versionResourceName,
        versionId: parseVersionIdFromResourceName(versionResourceName),
      };
    } catch (err) {
      if (err instanceof IntegrationSecretAccessError) {
        throw err;
      }
      const message = err instanceof Error ? err.message : String(err);
      throw new IntegrationSecretAccessError(`addSecretVersion failed: ${message}`);
    }
  }

  async createSecret(secretId: string): Promise<{ secretResourceName: string }> {
    const parent = `projects/${this.projectId}`;
    try {
      const [secret] = await this.client.createSecret({
        parent,
        secretId,
        secret: { replication: { automatic: {} } },
      });
      if (!secret.name) {
        throw new IntegrationSecretAccessError('createSecret returned no resource name');
      }
      return { secretResourceName: secret.name };
    } catch (err) {
      if (err instanceof IntegrationSecretAccessError) {
        throw err;
      }
      const message = err instanceof Error ? err.message : String(err);
      throw new IntegrationSecretAccessError(`createSecret failed: ${message}`);
    }
  }

  async disableSecretVersion(versionResourceName: string): Promise<void> {
    try {
      await this.client.disableSecretVersion({ name: versionResourceName });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      throw new IntegrationSecretAccessError(`disableSecretVersion failed: ${message}`);
    }
  }
}

export function createGcpSecretManagerCredentialsProvider(
  options?: Partial<GcpSecretManagerCredentialsProviderOptions>,
): GcpSecretManagerCredentialsProvider {
  return new GcpSecretManagerCredentialsProvider(options);
}
