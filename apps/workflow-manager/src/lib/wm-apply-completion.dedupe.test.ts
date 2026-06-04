import { Prisma } from '@repo/database/client';
import { describe, expect, it } from 'vitest';
import { isWmTransitionSeqUniqueViolation } from '@/lib/wm-apply-completion';

describe('isWmTransitionSeqUniqueViolation', () => {
  it('detects P2002 on instanceId+seq', () => {
    const err = new Prisma.PrismaClientKnownRequestError(
      'Unique constraint failed on the fields: (`instanceId`,`seq`)',
      {
        code: 'P2002',
        clientVersion: 'test',
        meta: { target: ['instanceId', 'seq'] },
      },
    );
    expect(isWmTransitionSeqUniqueViolation(err)).toBe(true);
  });

  it('ignores other unique violations', () => {
    const err = new Prisma.PrismaClientKnownRequestError('Unique', {
      code: 'P2002',
      clientVersion: 'test',
      meta: { target: ['ingestArtifactId'] },
    });
    expect(isWmTransitionSeqUniqueViolation(err)).toBe(false);
  });
});
