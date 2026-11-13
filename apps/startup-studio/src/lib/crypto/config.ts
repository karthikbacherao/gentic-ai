import type { DataEncryptionConfig, EncryptionPolicy } from './types';

function readEnv(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value && value.length > 0 ? value : undefined;
}

export function parseEncryptionPolicy(raw?: string): EncryptionPolicy {
  return raw === 'fail-closed' ? 'fail-closed' : 'dual-read';
}

/**
 * Encryption defaults off unless explicitly enabled.
 * Production operators must set LAUNCHOS_DATA_ENCRYPTION=on with KEK secrets.
 */
export function isDataEncryptionEnabled(): boolean {
  const explicit = readEnv('LAUNCHOS_DATA_ENCRYPTION')?.toLowerCase();
  if (explicit === 'on' || explicit === 'true' || explicit === '1') return true;
  if (explicit === 'off' || explicit === 'false' || explicit === '0') return false;
  return false;
}

export function getEncryptionPolicy(): EncryptionPolicy {
  return parseEncryptionPolicy(readEnv('LAUNCHOS_DATA_ENCRYPTION_POLICY'));
}

export function getCurrentKeyVersion(): number {
  const raw = readEnv('LAUNCHOS_DATA_KEK_VERSION');
  const n = raw ? Number.parseInt(raw, 10) : 1;
  return Number.isFinite(n) && n >= 1 ? n : 1;
}

export function getDataEncryptionConfig(): DataEncryptionConfig {
  return {
    enabled: isDataEncryptionEnabled(),
    policy: getEncryptionPolicy(),
    currentVersion: getCurrentKeyVersion(),
  };
}

export function getKekBase64(): string | undefined {
  return readEnv('LAUNCHOS_DATA_KEK');
}

export function getKekPriorJson(): string | undefined {
  return readEnv('LAUNCHOS_DATA_KEK_PRIOR');
}

export function getBlindIndexKeyBase64(): string | undefined {
  return readEnv('LAUNCHOS_DATA_BLIND_INDEX_KEY');
}
