import {
  createPartFromUri,
  createUserContent,
  type GoogleGenAI,
} from '@google/genai';
import { createGoogleGenAIClient } from './google-genai-client';

const DEFAULT_EXTRACT_MODEL = 'gemini-3.5-flash';

const QUICK_EXTRACT_PROMPT = `
Extract all readable content from this file as clean markdown.
Preserve headings, lists, tables, and code blocks where possible.
Do not add commentary outside the document content.
Return only markdown.
`.trim();

export type QuickExtractInput = {
  buffer: Buffer;
  fileName: string;
  mimeType: string;
  client?: GoogleGenAI;
};

export type QuickExtractResult = {
  markdown: string;
  geminiFileName: string | null;
  model: string;
};

export function resolveExtractModel(): string {
  return (
    process.env.LAUNCHOS_EXTRACT_MODEL?.trim() ||
    process.env.KNOWLEDGE_EXTRACT_MODEL?.trim() ||
    DEFAULT_EXTRACT_MODEL
  );
}

/** Uploads bytes to Gemini Files API, extracts markdown, deletes the file. */
export async function quickExtractToMarkdown(
  input: QuickExtractInput,
): Promise<QuickExtractResult> {
  const client = input.client ?? createGoogleGenAIClient();
  const model = resolveExtractModel();
  const mimeType = input.mimeType || 'application/octet-stream';
  const blob = new Blob([Uint8Array.from(input.buffer)], { type: mimeType });

  let uploadedName: string | null = null;

  try {
    const uploaded = await client.files.upload({
      file: blob,
      config: {
        mimeType,
        displayName: input.fileName,
      },
    });

    if (!uploaded.uri || !uploaded.mimeType) {
      throw new Error('Gemini file upload missing uri or mimeType');
    }

    uploadedName = uploaded.name ?? null;

    const response = await client.models.generateContent({
      model,
      contents: createUserContent([
        createPartFromUri(uploaded.uri, uploaded.mimeType),
        QUICK_EXTRACT_PROMPT,
      ]),
    });

    const markdown = response.text?.trim();
    if (!markdown) {
      throw new Error('Gemini quick-extract returned empty markdown');
    }

    return {
      markdown,
      geminiFileName: uploadedName,
      model,
    };
  } finally {
    if (uploadedName) {
      try {
        await client.files.delete({ name: uploadedName });
      } catch (deleteError) {
        console.error(`Failed to delete Gemini upload ${uploadedName}`, deleteError);
      }
    }
  }
}
