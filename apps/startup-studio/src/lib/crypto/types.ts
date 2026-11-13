export type FieldContext = {
  table: string;
  column: string;
  tenantId: string;
  userId: string;
  /** Prefer stable row id when known. */
  rowId?: string;
  /** Used when rowId is unavailable (e.g. pre-insert). */
  logicalKey?: string;
};

export type EncryptionPolicy = 'dual-read' | 'fail-closed';

export type DataEncryptionConfig = {
  enabled: boolean;
  policy: EncryptionPolicy;
  currentVersion: number;
};

export class EncryptionConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'EncryptionConfigError';
  }
}

export class DecryptionFailedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DecryptionFailedError';
  }
}

export class PlaintextForbiddenError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PlaintextForbiddenError';
  }
}

export class UnknownKeyVersionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UnknownKeyVersionError';
  }
}
