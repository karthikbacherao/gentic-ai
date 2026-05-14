import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const authMocks = vi.hoisted(() => ({
  assertCanMutate: vi.fn(() => null as NextResponse | null),
}));

vi.mock('@/lib/api-auth', () => ({
  assertCanMutate: authMocks.assertCanMutate,
}));

const envMocks = vi.hoisted(() => ({
  getWorkflowCompilerGeminiApiKey: vi.fn(() => undefined as string | undefined),
  getWorkflowCompilerGeminiModel: vi.fn(() => 'gemini-2.0-flash'),
}));

vi.mock('@/lib/env', () => ({
  getWorkflowCompilerGeminiApiKey: envMocks.getWorkflowCompilerGeminiApiKey,
  getWorkflowCompilerGeminiModel: envMocks.getWorkflowCompilerGeminiModel,
}));

const wmMocks = vi.hoisted(() => ({
  compileWorkflowWithLlm: vi.fn(),
  hasCompileErrors: vi.fn(() => false),
}));

vi.mock('@repo/lib/gentic/wm', () => ({
  compileWorkflowWithLlm: wmMocks.compileWorkflowWithLlm,
  hasCompileErrors: wmMocks.hasCompileErrors,
}));

import { POST } from './route';

function postJson(body: unknown) {
  return new NextRequest('http://localhost/api/v1/definitions/compile', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

describe('POST /api/v1/definitions/compile', () => {
  beforeEach(() => {
    authMocks.assertCanMutate.mockReset().mockReturnValue(null);
    envMocks.getWorkflowCompilerGeminiApiKey.mockReset().mockReturnValue(undefined);
    envMocks.getWorkflowCompilerGeminiModel.mockReset().mockReturnValue('gemini-2.0-flash');
    wmMocks.compileWorkflowWithLlm.mockReset();
    wmMocks.hasCompileErrors.mockReset().mockReturnValue(false);
  });

  it('returns 400 when body omits workflow source', async () => {
    const res = await POST(postJson({ inputFormat: 'auto' }));
    expect(res.status).toBe(400);
  });

  it('returns 503 when no Gemini API key is configured', async () => {
    envMocks.getWorkflowCompilerGeminiApiKey.mockReturnValue(undefined);
    const res = await POST(postJson({ workflowSource: 'Do step A then B.' }));
    expect(res.status).toBe(503);
    const json = (await res.json()) as { error: string };
    expect(json.error).toMatch(/Gemini API key/i);
  });

  it('returns 200 with graph when compile succeeds', async () => {
    envMocks.getWorkflowCompilerGeminiApiKey.mockReturnValue('fake-key');
    wmMocks.compileWorkflowWithLlm.mockResolvedValue({
      graph: { schemaVersion: 1, steps: [], compilerVersion: 't', inputFormat: 'text' as const },
      diagnostics: [],
    });
    wmMocks.hasCompileErrors.mockReturnValue(false);
    const res = await POST(postJson({ workflowSource: 'One sequential step.' }));
    expect(res.status).toBe(200);
    const json = (await res.json()) as { graph: unknown; diagnostics: unknown[] };
    expect(json.graph).toBeDefined();
    expect(Array.isArray(json.diagnostics)).toBe(true);
  });

  it('returns 422 when compiler reports errors', async () => {
    envMocks.getWorkflowCompilerGeminiApiKey.mockReturnValue('fake-key');
    wmMocks.compileWorkflowWithLlm.mockResolvedValue({
      graph: {},
      diagnostics: [{ severity: 'error' as const, message: 'x' }],
    });
    wmMocks.hasCompileErrors.mockReturnValue(true);
    const res = await POST(postJson({ sourceMarkdown: 'Invalid workflow.' }));
    expect(res.status).toBe(422);
  });
});
