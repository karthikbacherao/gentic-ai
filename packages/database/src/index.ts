// Export the Prisma client instance as default
export { default } from '../prisma/prisma';
export { default as prisma } from '../prisma/prisma';

// Export the DatabaseService
export { default as DatabaseService } from './services/DatabaseService';
export type { 
  DatabaseOperation, 
  DatabaseResponse, 
  SecurityContext, 
  AuditTrail 
} from './services/DatabaseService';

// Re-export Prisma types
export * from '@prisma/client';
