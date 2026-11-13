const ENVELOPE_RE =
  /^enc:v(\d+)\.([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)$/;

export type ParsedEnvelope = {
  version: number;
  iv: Buffer;
  ciphertext: Buffer;
  tag: Buffer;
};

function b64urlEncode(buf: Buffer): string {
  return buf
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function b64urlDecode(value: string): Buffer {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64');
}

export function isEnvelope(value: unknown): value is string {
  return typeof value === 'string' && ENVELOPE_RE.test(value);
}

export function packEnvelope(input: {
  version: number;
  iv: Buffer;
  ciphertext: Buffer;
  tag: Buffer;
}): string {
  return `enc:v${input.version}.${b64urlEncode(input.iv)}.${b64urlEncode(input.ciphertext)}.${b64urlEncode(input.tag)}`;
}

export function parseEnvelope(value: string): ParsedEnvelope {
  const match = ENVELOPE_RE.exec(value);
  if (!match) {
    throw new Error('Not a valid encryption envelope');
  }
  return {
    version: Number.parseInt(match[1]!, 10),
    iv: b64urlDecode(match[2]!),
    ciphertext: b64urlDecode(match[3]!),
    tag: b64urlDecode(match[4]!),
  };
}
