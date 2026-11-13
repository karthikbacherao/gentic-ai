const TEXT_EXT = ['.txt', '.md', '.vtt', '.csv'];

export function extensionOf(filename: string): string {
  const lower = filename.toLowerCase();
  const idx = lower.lastIndexOf('.');
  return idx >= 0 ? lower.slice(idx) : '';
}

export function isTextExtractableFilename(filename: string): boolean {
  return TEXT_EXT.includes(extensionOf(filename));
}

export function isAllowedInterviewFilename(filename: string): boolean {
  return ['.txt', '.md', '.vtt', '.docx', '.pdf', '.csv'].includes(extensionOf(filename));
}

/**
 * Best-effort plain text from upload bytes.
 * .docx/.pdf fail closed — caller should prompt paste.
 */
export function extractPlainTextFromBytes(input: {
  filename: string;
  bytes: Buffer;
  mimeType?: string;
}): { ok: true; text: string } | { ok: false; error: string; suggestPaste: true } {
  const ext = extensionOf(input.filename);
  if (TEXT_EXT.includes(ext) || (input.mimeType || '').startsWith('text/')) {
    const text = input.bytes.toString('utf8').trim();
    if (!text) {
      return { ok: false, error: 'File is empty', suggestPaste: true };
    }
    return { ok: true, text };
  }
  if (ext === '.pdf' || ext === '.docx') {
    return {
      ok: false,
      error: `Could not extract text from ${ext}. Paste the notes or transcript instead.`,
      suggestPaste: true,
    };
  }
  return {
    ok: false,
    error: 'Unsupported file type for text extract. Paste the notes instead.',
    suggestPaste: true,
  };
}

export function resolveInterviewSourceText(input: {
  pastedText?: string;
  extractedPlainText?: string;
}): string {
  const paste = (input.pastedText ?? '').trim();
  if (paste) return paste;
  return (input.extractedPlainText ?? '').trim();
}
