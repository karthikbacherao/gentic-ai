import { describe, expect, it } from 'vitest';
import { redactSensitivePlainJson } from './wm-log-redaction';

describe('wm-log-redaction (S5)', () => {
  it('redacts sensitive keys case-insensitively', () => {
    const out = redactSensitivePlainJson({
      ok: true,
      resumeToken: 'secret-plain',
      nested: { Authorization: 'Bearer x' },
    }) as Record<string, unknown>;
    expect(out.ok).toBe(true);
    expect(out.resumeToken).toBe('[redacted]');
    expect((out.nested as Record<string, unknown>).Authorization).toBe('[redacted]');
  });

  it('preserves non-sensitive fields', () => {
    const out = redactSensitivePlainJson({ tenantId: 't1', instanceId: 'i1' }) as Record<string, unknown>;
    expect(out).toEqual({ tenantId: 't1', instanceId: 'i1' });
  });
});
