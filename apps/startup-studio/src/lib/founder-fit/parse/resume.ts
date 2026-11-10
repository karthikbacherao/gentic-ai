import type { GoogleGenAI } from '@google/genai';
import type { Stage1ProfileDraft } from '@/lib/founder-fit/artifacts/stage1-schema';
import { downloadFounderBlob } from '@/lib/founder-fit/storage/blob-storage';
import { getUploadById, updateUploadParse } from '@/lib/founder-fit/uploads/store';
import { appendWorkspaceEvent } from '@/lib/workspace-memory/events';
import { canUseGemini } from './google-genai-client';
import { quickExtractToMarkdown, type QuickExtractResult } from './gemini-quick-extract';
import { emptyResumeExtract, type ResumeExtract } from './extract-schema';
import { structureProfileFromMarkdown, type StructureProfileResult } from './structure-profile';

export type ParseResumeResult = {
  uploadId: string;
  parseStatus: 'ready' | 'failed';
  extract: ResumeExtract;
  markdownPreview: string | null;
  model: string | null;
  error?: string;
};

export type ParseResumeDeps = {
  downloadBlob?: (storageKey: string) => Promise<Buffer>;
  quickExtract?: (input: {
    buffer: Buffer;
    fileName: string;
    mimeType: string;
    client?: GoogleGenAI;
  }) => Promise<QuickExtractResult>;
  structure?: (markdown: string, client?: GoogleGenAI) => Promise<StructureProfileResult>;
  client?: GoogleGenAI;
};

/**
 * Download resume bytes → Gemini quick-extract → zod-structured profile.
 * Fail-soft: never throws; sets FounderUpload.parseStatus to ready|failed.
 */
export async function parseFounderResume(input: {
  tenantId: string;
  userId: string;
  uploadId: string;
  deps?: ParseResumeDeps;
}): Promise<ParseResumeResult> {
  const upload = await getUploadById({
    tenantId: input.tenantId,
    userId: input.userId,
    uploadId: input.uploadId,
  });

  if (!upload) {
    return {
      uploadId: input.uploadId,
      parseStatus: 'failed',
      extract: emptyResumeExtract(),
      markdownPreview: null,
      model: null,
      error: 'Upload not found',
    };
  }

  const quickExtract = input.deps?.quickExtract ?? quickExtractToMarkdown;
  const structure = input.deps?.structure ?? structureProfileFromMarkdown;
  const downloadBlob = input.deps?.downloadBlob ?? downloadFounderBlob;

  try {
    if (!input.deps?.quickExtract && !input.deps?.client && !canUseGemini()) {
      const failed = await persistFailure(upload, 'Gemini credentials not configured');
      return failed;
    }

    const buffer = await downloadBlob(upload.storageKey);
    const extracted = await quickExtract({
      buffer,
      fileName: upload.filename,
      mimeType: upload.mimeType,
      client: input.deps?.client,
    });

    const structured = await structure(extracted.markdown, input.deps?.client);
    const parseStatus = structured.applied ? 'ready' : 'failed';
    const parseJson = {
      markdownPreview: extracted.markdown.slice(0, 2000),
      extract: structured.extract,
      model: structured.model || extracted.model,
      error: structured.error ?? null,
    };

    await updateUploadParse({
      tenantId: input.tenantId,
      userId: input.userId,
      uploadId: upload.id,
      parseStatus,
      parseJson,
    });

    await appendWorkspaceEvent({
      tenantId: input.tenantId,
      userId: input.userId,
      eventType: 'parse_completed',
      payload: {
        uploadId: upload.id,
        parseStatus,
        applied: structured.applied,
        model: parseJson.model,
      },
    });

    return {
      uploadId: upload.id,
      parseStatus,
      extract: structured.extract,
      markdownPreview: parseJson.markdownPreview,
      model: parseJson.model,
      error: structured.error,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Parse failed';
    return persistFailure(upload, message);
  }
}

async function persistFailure(
  upload: { id: string; tenantId: string; userId: string },
  message: string,
): Promise<ParseResumeResult> {
  await updateUploadParse({
    tenantId: upload.tenantId,
    userId: upload.userId,
    uploadId: upload.id,
    parseStatus: 'failed',
    parseJson: { error: message, extract: emptyResumeExtract() },
  });

  await appendWorkspaceEvent({
    tenantId: upload.tenantId,
    userId: upload.userId,
    eventType: 'parse_completed',
    payload: { uploadId: upload.id, parseStatus: 'failed', error: message },
  }).catch(() => undefined);

  return {
    uploadId: upload.id,
    parseStatus: 'failed',
    extract: emptyResumeExtract(),
    markdownPreview: null,
    model: null,
    error: message,
  };
}

/** Apply parse suggestions onto a draft without overwriting founder-edited non-empty fields. */
export function applyResumeExtractToDraft(
  draft: Stage1ProfileDraft,
  extract: ResumeExtract,
): Stage1ProfileDraft {
  return {
    ...draft,
    mirror: {
      ...draft.mirror,
      domainTenure: draft.mirror.domainTenure?.trim()
        ? draft.mirror.domainTenure
        : extract.domainTenure || draft.mirror.domainTenure || '',
      techStack: draft.mirror.techStack?.trim()
        ? draft.mirror.techStack
        : extract.techStack || draft.mirror.techStack || '',
      distribution: draft.mirror.distribution?.trim()
        ? draft.mirror.distribution
        : extract.distribution || draft.mirror.distribution || '',
      verifiedByFounder: false,
    },
    baselines: {
      ...draft.baselines,
      executionHistory: draft.baselines.executionHistory?.trim()
        ? draft.baselines.executionHistory
        : extract.executionHistory || draft.baselines.executionHistory || '',
      functionalSuperpower:
        draft.baselines.functionalSuperpower ||
        extract.functionalSuperpowerHint ||
        undefined,
    },
  };
}
