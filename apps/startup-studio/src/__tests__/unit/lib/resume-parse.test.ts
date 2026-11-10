import { afterEach, describe, expect, it, vi } from 'vitest';
import { uploadFounderBlob, resetFounderBlobMemory } from '@/lib/founder-fit/storage/blob-storage';
import {
  createUploadRecord,
  resetUploadMemory,
} from '@/lib/founder-fit/uploads/store';
import { resetWorkspaceEventMemory } from '@/lib/workspace-memory/events';
import { emptyStage1Draft } from '@/lib/founder-fit/artifacts/stage1-schema';
import { applyResumeExtractToDraft, parseFounderResume } from '@/lib/founder-fit/parse/resume';
import { quickExtractToMarkdown } from '@/lib/founder-fit/parse/gemini-quick-extract';
import { structureProfileFromMarkdown } from '@/lib/founder-fit/parse/structure-profile';

describe('quickExtractToMarkdown', () => {
  it('uploads, generates markdown, and deletes the file', async () => {
    const deleteMock = vi.fn().mockResolvedValue(undefined);
    const client = {
      files: {
        upload: vi.fn().mockResolvedValue({
          name: 'files/test-upload',
          uri: 'https://example/files/test-upload',
          mimeType: 'application/pdf',
        }),
        delete: deleteMock,
      },
      models: {
        generateContent: vi.fn().mockResolvedValue({
          text: '# Resume\n\nBuilt APIs',
        }),
      },
    };

    const result = await quickExtractToMarkdown({
      buffer: Buffer.from('%PDF-1.4'),
      fileName: 'resume.pdf',
      mimeType: 'application/pdf',
      client: client as never,
    });

    expect(result.markdown).toContain('Resume');
    expect(deleteMock).toHaveBeenCalledWith({ name: 'files/test-upload' });
  });
});

describe('structureProfileFromMarkdown', () => {
  it('returns empty extract on invalid JSON (fail-soft)', async () => {
    const client = {
      models: {
        generateContent: async () => ({ text: 'not-json' }),
      },
    };
    const result = await structureProfileFromMarkdown('# resume', client as never);
    expect(result.applied).toBe(false);
    expect(result.extract.domainTenure).toBe('');
  });

  it('parses fenced JSON into extract schema', async () => {
    const client = {
      models: {
        generateContent: async () => ({
          text: `\`\`\`json
{"domainTenure":"10y SaaS","techStack":"Next.js","distribution":"Warm network","executionHistory":"Shipped v2","functionalSuperpowerHint":"full_stack_ai","summary":"Builder"}
\`\`\``,
        }),
      },
    };
    const result = await structureProfileFromMarkdown('# resume', client as never);
    expect(result.applied).toBe(true);
    expect(result.extract.domainTenure).toBe('10y SaaS');
    expect(result.extract.functionalSuperpowerHint).toBe('full_stack_ai');
  });
});

describe('parseFounderResume + applyResumeExtractToDraft', () => {
  afterEach(() => {
    resetFounderBlobMemory();
    resetUploadMemory();
    resetWorkspaceEventMemory();
  });

  it('orchestrates extract → structure → upload parseStatus ready', async () => {
    const storageKey = 'tenant/user/upl/resume.pdf';
    await uploadFounderBlob({
      storageKey,
      body: Buffer.from('pdf'),
      mimeType: 'application/pdf',
    });
    const upload = await createUploadRecord({
      tenantId: 't1',
      userId: 'u1',
      filename: 'resume.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 3,
      storageKey,
    });

    const result = await parseFounderResume({
      tenantId: 't1',
      userId: 'u1',
      uploadId: upload.id,
      deps: {
        quickExtract: async () => ({
          markdown: '# Resume',
          geminiFileName: null,
          model: 'test-model',
        }),
        structure: async () => ({
          extract: {
            domainTenure: '8 years ops',
            techStack: 'Node',
            distribution: 'LinkedIn',
            executionHistory: 'Launched pilot',
            functionalSuperpowerHint: 'domain_ops' as const,
            summary: '',
          },
          model: 'test-model',
          applied: true,
        }),
      },
    });

    expect(result.parseStatus).toBe('ready');
    expect(result.extract.executionHistory).toBe('Launched pilot');
  });

  it('fills empty mirror + Input 5 without overwriting edits', () => {
    const draft = emptyStage1Draft();
    draft.mirror.techStack = 'Keep my stack note';
    const next = applyResumeExtractToDraft(draft, {
      domainTenure: 'From resume',
      techStack: 'Should not overwrite',
      distribution: 'From resume dist',
      executionHistory: '24mo log',
      functionalSuperpowerHint: 'product_ux',
      summary: '',
    });

    expect(next.mirror.domainTenure).toBe('From resume');
    expect(next.mirror.techStack).toBe('Keep my stack note');
    expect(next.mirror.distribution).toBe('From resume dist');
    expect(next.baselines.executionHistory).toBe('24mo log');
    expect(next.baselines.functionalSuperpower).toBe('product_ux');
    expect(next.mirror.verifiedByFounder).toBe(false);
  });

  it('fail-soft when Gemini unavailable and no deps', async () => {
    const storageKey = 'tenant/user/upl/resume2.pdf';
    await uploadFounderBlob({
      storageKey,
      body: Buffer.from('pdf'),
      mimeType: 'application/pdf',
    });
    const upload = await createUploadRecord({
      tenantId: 't1',
      userId: 'u1',
      filename: 'resume2.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 3,
      storageKey,
    });

    delete process.env.GOOGLE_AI_API_KEY;
    delete process.env.GOOGLE_API_KEY;
    delete process.env.GEMINI_API_KEY;
    delete process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    delete process.env.GOOGLE_GENAI_USE_VERTEXAI;

    const result = await parseFounderResume({
      tenantId: 't1',
      userId: 'u1',
      uploadId: upload.id,
    });

    expect(result.parseStatus).toBe('failed');
    expect(result.error).toMatch(/Gemini credentials/i);
  });
});
