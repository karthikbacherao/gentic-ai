import {
  getBlindIndexKeyBase64,
  getCurrentKeyVersion,
  getKekBase64,
  getKekPriorJson,
  isDataEncryptionEnabled,
} from './config';
import { EncryptionConfigError, UnknownKeyVersionError } from './types';

export type Keyring = {
  currentVersion: number;
  keys: Map<number, Buffer>;
};

let cachedKeyring: Keyring | null = null;
let cachedBlindKey: Buffer | null | undefined;

function decodeKeyMaterial(raw: string, label: string): Buffer {
  let buf: Buffer;
  try {
    buf = Buffer.from(raw, 'base64');
  } catch {
    throw new EncryptionConfigError(`${label} is not valid base64`);
  }
  if (buf.length !== 32) {
    throw new EncryptionConfigError(`${label} must decode to exactly 32 bytes (got ${buf.length})`);
  }
  return buf;
}

export function resetCryptoKeyCache(): void {
  cachedKeyring = null;
  cachedBlindKey = undefined;
}

export function loadKeyring(): Keyring {
  if (cachedKeyring) return cachedKeyring;

  const currentVersion = getCurrentKeyVersion();
  const keys = new Map<number, Buffer>();

  const current = getKekBase64();
  if (!current) {
    throw new EncryptionConfigError(
      'LAUNCHOS_DATA_KEK is required when LAUNCHOS_DATA_ENCRYPTION=on',
    );
  }
  keys.set(currentVersion, decodeKeyMaterial(current, 'LAUNCHOS_DATA_KEK'));

  const priorRaw = getKekPriorJson();
  if (priorRaw) {
    let prior: Record<string, string>;
    try {
      prior = JSON.parse(priorRaw) as Record<string, string>;
    } catch {
      throw new EncryptionConfigError('LAUNCHOS_DATA_KEK_PRIOR must be valid JSON');
    }
    for (const [ver, material] of Object.entries(prior)) {
      const version = Number.parseInt(ver, 10);
      if (!Number.isFinite(version) || version < 1) continue;
      if (typeof material !== 'string' || !material.trim()) continue;
      keys.set(version, decodeKeyMaterial(material.trim(), `LAUNCHOS_DATA_KEK_PRIOR[${ver}]`));
    }
  }

  cachedKeyring = { currentVersion, keys };
  return cachedKeyring;
}

export function getEncryptKey(): { version: number; key: Buffer } {
  if (!isDataEncryptionEnabled()) {
    throw new EncryptionConfigError('Data encryption is disabled');
  }
  const ring = loadKeyring();
  const key = ring.keys.get(ring.currentVersion);
  if (!key) {
    throw new EncryptionConfigError(`Missing KEK for version ${ring.currentVersion}`);
  }
  return { version: ring.currentVersion, key };
}

export function getDecryptKey(version: number): Buffer {
  const ring = loadKeyring();
  const key = ring.keys.get(version);
  if (!key) {
    throw new UnknownKeyVersionError(`No KEK registered for version ${version}`);
  }
  return key;
}

export function getBlindIndexKey(): Buffer {
  if (cachedBlindKey !== undefined) {
    if (!cachedBlindKey) {
      throw new EncryptionConfigError('LAUNCHOS_DATA_BLIND_INDEX_KEY is required');
    }
    return cachedBlindKey;
  }

  const raw = getBlindIndexKeyBase64();
  if (!raw) {
    cachedBlindKey = null;
    throw new EncryptionConfigError(
      'LAUNCHOS_DATA_BLIND_INDEX_KEY is required for email blind indexes',
    );
  }
  cachedBlindKey = decodeKeyMaterial(raw, 'LAUNCHOS_DATA_BLIND_INDEX_KEY');
  return cachedBlindKey;
}

export function hasBlindIndexKey(): boolean {
  try {
    getBlindIndexKey();
    return true;
  } catch {
    return false;
  }
}
