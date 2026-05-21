import { describe, expect, it, vi } from 'vitest';

import {
  buildSecretVersionResourceName,
  GcpSecretManagerCredentialsProvider,
  parseVersionIdFromResourceName,
} from './gcp-secret-manager.js';

describe('buildSecretVersionResourceName', () => {
  it('appends versions/latest when version is latest', () => {
    expect(
      buildSecretVersionResourceName('projects/p/secrets/s', 'latest'),
    ).toBe('projects/p/secrets/s/versions/latest');
  });

  it('appends numeric version id', () => {
    expect(buildSecretVersionResourceName('projects/p/secrets/s', '3')).toBe(
      'projects/p/secrets/s/versions/3',
    );
  });
});

describe('parseVersionIdFromResourceName', () => {
  it('extracts trailing version segment', () => {
    expect(parseVersionIdFromResourceName('projects/p/secrets/s/versions/7')).toBe('7');
  });
});

describe('GcpSecretManagerCredentialsProvider', () => {
  it('accessSecret decodes payload bytes', async () => {
    const accessSecretVersion = vi.fn().mockResolvedValue([
      { payload: { data: Buffer.from('api-key-xyz', 'utf8') } },
    ]);
    const provider = new GcpSecretManagerCredentialsProvider({
      projectId: 'test-project',
      client: { accessSecretVersion, addSecretVersion: vi.fn(), createSecret: vi.fn() },
    });

    const value = await provider.accessSecret({
      secretResourceName: 'projects/test-project/secrets/my-secret',
      secretVersion: '2',
    });

    expect(value).toBe('api-key-xyz');
    expect(accessSecretVersion).toHaveBeenCalledWith({
      name: 'projects/test-project/secrets/my-secret/versions/2',
    });
  });

  it('addSecretVersion returns version id', async () => {
    const addSecretVersion = vi.fn().mockResolvedValue([
      { name: 'projects/test-project/secrets/my-secret/versions/4' },
    ]);
    const provider = new GcpSecretManagerCredentialsProvider({
      projectId: 'test-project',
      client: {
        accessSecretVersion: vi.fn(),
        addSecretVersion,
        createSecret: vi.fn(),
      },
    });

    const result = await provider.addSecretVersion(
      'projects/test-project/secrets/my-secret',
      'new-key',
    );

    expect(result.versionId).toBe('4');
    expect(addSecretVersion).toHaveBeenCalledWith(
      expect.objectContaining({
        parent: 'projects/test-project/secrets/my-secret',
      }),
    );
  });
});
