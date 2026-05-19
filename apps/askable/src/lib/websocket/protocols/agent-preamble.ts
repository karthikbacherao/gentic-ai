/**
 * Telephony call intro (preamble) PCM assets and selection.
 *
 * Assets: `assets/exotel/preambles/{variant}-{8000|16000|24000}.pcm` (s16le mono).
 * Legacy (kept, not used by this module): `assets/exotel/agent-preamble-8000.pcm`.
 * Regenerate: `apps/askable/scripts/generate-telephony-preambles.sh`
 */

import fs from 'fs';
import path from 'path';
import { resample } from 'wave-resampler';
import { createLogger } from '@/lib/utils/logger';
import { normalizePhoneNumber } from '@/lib/phone';

const logger = createLogger('agent-preamble');

export type PreambleVariant = 'indian-english' | 'us-english';
export type TelephonyProvider = 'exotel' | 'twilio';

const VALID_VARIANTS: PreambleVariant[] = ['indian-english', 'us-english'];
const NATIVE_PCM_RATES = [8000, 16000, 24000] as const;
type NativePcmRate = (typeof NATIVE_PCM_RATES)[number];

const pcmCache = new Map<string, Buffer | null>();

export interface ResolvePreambleVariantInput {
  provider: TelephonyProvider;
  /** Business / outgoing line (Exotel `to`, Twilio `From` on outbound, etc.) */
  businessPhone?: string | null;
  /** Caller number — used only when business line is missing */
  callerPhone?: string | null;
  sessionVariant?: PreambleVariant | null;
}

export interface ResolveBusinessLinePhoneInput {
  provider: TelephonyProvider;
  from?: string | null;
  to?: string | null;
}

/**
 * Pick the platform-owned line for preamble locale.
 * Inbound: `To` is usually the business number. Outbound (Twilio): `From` is the outgoing number.
 */
export function resolveBusinessLinePhone(input: ResolveBusinessLinePhoneInput): string | null {
  const from = input.from ? normalizePhoneNumber(input.from) : null;
  const to = input.to ? normalizePhoneNumber(input.to) : null;
  if (!from && !to) return null;

  if (input.provider === 'twilio') {
    const variantFrom = variantFromPhoneNumber(from);
    const variantTo = variantFromPhoneNumber(to);
    if (variantFrom && variantTo && variantFrom !== variantTo) {
      return from;
    }
    if (variantFrom) return from;
    if (variantTo) return to;
    return to || from;
  }

  return to || from;
}

export interface PrepareAgentPreambleInput extends ResolvePreambleVariantInput {
  targetSampleRate: number;
}

export interface PrepareAgentPreambleResult {
  pcm: Buffer;
  variant: PreambleVariant;
  nativeSampleRate: NativePcmRate;
  targetSampleRate: number;
}

function preambleAssetsDir(): string {
  return path.join(__dirname, 'assets', 'exotel', 'preambles');
}

function parseVariant(value: string | undefined | null): PreambleVariant | null {
  if (!value) return null;
  const v = value.trim().toLowerCase() as PreambleVariant;
  return VALID_VARIANTS.includes(v) ? v : null;
}

function defaultVariantForProvider(provider: TelephonyProvider): PreambleVariant {
  if (provider === 'twilio') {
    return parseVariant(process.env.TELEPHONY_PREAMBLE_TWILIO_DEFAULT) ?? 'us-english';
  }
  return parseVariant(process.env.TELEPHONY_PREAMBLE_EXOTEL_DEFAULT) ?? 'indian-english';
}

/** Digits-only phone for prefix rules (no leading +). */
function phoneDigits(phone: string | null | undefined): string {
  const normalized = normalizePhoneNumber(phone ?? '');
  if (!normalized) return '';
  return normalized.replace(/\D/g, '');
}

/**
 * Map a phone number to a preamble variant using optional env rules, then heuristics.
 *
 * `TELEPHONY_PREAMBLE_PHONE_RULES` — comma-separated `prefix:variant` pairs, e.g.
 * `91:indian-english,1:us-english`
 */
export function variantFromPhoneNumber(phone: string | null | undefined): PreambleVariant | null {
  const digits = phoneDigits(phone);
  if (!digits) return null;

  const rulesRaw = process.env.TELEPHONY_PREAMBLE_PHONE_RULES;
  if (rulesRaw) {
    for (const part of rulesRaw.split(',')) {
      const [prefix, variantName] = part.split(':').map((s) => s.trim());
      const variant = parseVariant(variantName);
      if (prefix && variant && digits.startsWith(prefix)) {
        return variant;
      }
    }
  }

  if (digits.startsWith('91')) return 'indian-english';
  if (digits.startsWith('1') && digits.length >= 11) return 'us-english';
  // 10-digit Indian mobile (starts 6–9) without country code
  if (digits.length === 10 && /^[6-9]/.test(digits)) return 'indian-english';

  return null;
}

/**
 * Resolve which preamble variant to play.
 * Priority: session override → phone (business line, then caller) → provider default → env default.
 */
export function resolvePreambleVariant(input: ResolvePreambleVariantInput): PreambleVariant {
  const sessionVariant = parseVariant(input.sessionVariant ?? undefined);
  if (sessionVariant) return sessionVariant;

  const explicit = parseVariant(process.env.TELEPHONY_PREAMBLE_VARIANT);
  if (explicit) return explicit;

  const fromBusiness = variantFromPhoneNumber(input.businessPhone);
  if (fromBusiness) return fromBusiness;

  const fromCaller = variantFromPhoneNumber(input.callerPhone);
  if (fromCaller) return fromCaller;

  return defaultVariantForProvider(input.provider);
}

function chooseNativeSampleRate(targetSampleRate: number): NativePcmRate {
  if (targetSampleRate >= 24000) return 24000;
  if (targetSampleRate <= 8000) return 8000;
  return 16000;
}

function loadPreamblePcmFile(variant: PreambleVariant, nativeRate: NativePcmRate): Buffer | null {
  const cacheKey = `${variant}-${nativeRate}`;
  if (pcmCache.has(cacheKey)) {
    return pcmCache.get(cacheKey) ?? null;
  }
  const filePath = path.join(preambleAssetsDir(), `${variant}-${nativeRate}.pcm`);
  try {
    const buf = fs.readFileSync(filePath);
    pcmCache.set(cacheKey, buf);
    logger.info('📢 Loaded telephony preamble PCM', {
      variant,
      nativeRate,
      bytes: buf.length,
      path: filePath,
    });
    return buf;
  } catch (err) {
    pcmCache.set(cacheKey, null);
    logger.warn('⚠️ Telephony preamble PCM not found', {
      variant,
      nativeRate,
      path: filePath,
      error: err instanceof Error ? err.message : String(err),
    });
    return null;
  }
}

export function resamplePcmToRate(pcm: Buffer, sourceRate: number, targetRate: number): Buffer {
  if (targetRate === sourceRate) return pcm;
  if (pcm.length < 2 || pcm.length % 2 !== 0) return pcm;
  const samples = new Int16Array(pcm.buffer, pcm.byteOffset, pcm.length / 2);
  const resampled = resample(samples, sourceRate, targetRate) as Int16Array;
  const buf = Buffer.allocUnsafe(resampled.length * 2);
  for (let i = 0; i < resampled.length; i++) {
    buf.writeInt16LE(resampled[i], i * 2);
  }
  return buf;
}

/**
 * Load preamble PCM for the resolved variant, using native 8/16/24 kHz assets when possible,
 * then resample only when the call rate does not match a native file.
 */
export function prepareAgentPreamblePcm(
  input: PrepareAgentPreambleInput
): PrepareAgentPreambleResult | null {
  const variant = resolvePreambleVariant(input);
  const nativeSampleRate = chooseNativeSampleRate(input.targetSampleRate);
  const raw = loadPreamblePcmFile(variant, nativeSampleRate);
  if (!raw || raw.length === 0) return null;

  let pcm = raw;
  if (input.targetSampleRate !== nativeSampleRate) {
    pcm = resamplePcmToRate(pcm, nativeSampleRate, input.targetSampleRate);
  }

  return {
    pcm,
    variant,
    nativeSampleRate,
    targetSampleRate: input.targetSampleRate,
  };
}
