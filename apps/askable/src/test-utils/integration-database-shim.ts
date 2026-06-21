/**
 * Vitest integration alias for `@repo/database`.
 * Routes under test import `prisma from '@repo/database'`; this shim ensures they share
 * the same lightweight test PrismaClient as `getTestPrisma()` (one engine per worker).
 */
import { getTestPrisma } from './test-database';

export default getTestPrisma();
