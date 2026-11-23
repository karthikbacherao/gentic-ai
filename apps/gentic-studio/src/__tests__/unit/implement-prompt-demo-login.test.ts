import { describe, expect, it } from 'vitest';
import { buildImplementPrompt } from '@/cms/prompts';
import type { StudioProjectRecord } from '@/lib/db/types';

function project(partial?: Partial<StudioProjectRecord>): StudioProjectRecord {
  return {
    id: 'proj_1',
    tenantId: 'gentic-studio',
    userId: 'operator',
    title: 'Pulse Ops',
    pitch: 'Ops automation',
    tier: 'mvp',
    slug: 'pulse-ops',
    pgSchema: 'pulse_ops',
    stage: 'implement',
    status: 'ready',
    githubRepo: 'gentic-ai/pulse-ops',
    githubUrl: 'https://github.com/gentic-ai/pulse-ops',
    platformAccessToken: null,
    platformTenantId: null,
    vercelProjectId: null,
    vercelDeploymentId: null,
    vercelDeploymentUrl: null,
    vercelAppUrl: null,
    vercelDeploymentStatus: null,
    recursiveSelfImprovement: false,
    rsiTimezone: 'UTC',
    rsiReleaseVersion: 0,
    rsiStatus: null,
    rsiLastError: null,
    rsiLastRunAt: null,
    rsiNextRunAt: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...partial,
  };
}

describe('implement prompt demo-login gate', () => {
  it('requires hashPassword from password.ts and forbids Buffer-salt scrypt', () => {
    const prompt = buildImplementPrompt(project());
    expect(prompt).toMatch(/hashPassword/);
    expect(prompt).toMatch(/src\/lib\/auth\/password\.ts/);
    expect(prompt).toMatch(/verifyPassword/);
    expect(prompt).toMatch(/Buffer/);
    expect(prompt).toMatch(/demo@gentic\.in/);
    expect(prompt).toMatch(/demo-password/);
    expect(prompt).toMatch(/starter-users/);
  });
});
