import { createMemoryAuthService, resetAuthMemoryStore } from './auth-memory';
import { createPrismaAuthService } from './auth-prisma';
import type { AuthDatabaseService } from './auth-types';
import { getDbConfig } from './config';
import {
  createMemoryEventsService,
  createMemoryWaitlistService,
} from './memory-service';
import {
  createPrismaEventsService,
  createPrismaWaitlistService,
} from './prisma-service';
import type { EventsService, WaitlistService } from './types';

let waitlistService: WaitlistService | undefined;
let eventsService: EventsService | undefined;
let authService: AuthDatabaseService | undefined;

export function getWaitlistService(): WaitlistService {
  if (!waitlistService) {
    waitlistService =
      getDbConfig().mode === 'prisma'
        ? createPrismaWaitlistService()
        : createMemoryWaitlistService();
  }
  return waitlistService;
}

export function getEventsService(): EventsService {
  if (!eventsService) {
    eventsService =
      getDbConfig().mode === 'prisma'
        ? createPrismaEventsService()
        : createMemoryEventsService();
  }
  return eventsService;
}

export function getAuthDatabaseService(): AuthDatabaseService {
  if (!authService) {
    authService =
      getDbConfig().mode === 'prisma' ? createPrismaAuthService() : createMemoryAuthService();
  }
  return authService;
}

export function resetDatabaseServiceCache(): void {
  waitlistService = undefined;
  eventsService = undefined;
  authService = undefined;
  resetAuthMemoryStore();
}

export { getDbConfig, getDbMode } from './config';
export type {
  WaitlistRecord,
  EventRecord,
  CreateWaitlistInput,
  UpdateWaitlistSurveyInput,
  CreateEventInput,
  DatabaseResponse,
} from './types';
