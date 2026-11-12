import type { DatabaseResponse } from './types';

export type UserRecord = {
  id: string;
  tenantId: string;
  userId: string;
  email: string;
  name: string;
  passwordHash: string;
  role: string;
  createdAt: string;
  updatedAt: string;
};

export type SessionRecord = {
  id: string;
  tenantId: string;
  userId: string;
  userPk: string;
  token: string;
  expiresAt: string;
  createdAt: string;
};

export type AuthDatabaseService = {
  findUserByEmail: (
    context: { tenantId: string },
    email: string,
  ) => Promise<DatabaseResponse<UserRecord>>;
  findUserByUserId: (
    context: { tenantId: string; userId: string },
  ) => Promise<DatabaseResponse<UserRecord>>;
  createUser: (
    context: { tenantId: string; userId: string },
    input: { email: string; name: string; passwordHash: string; role?: string },
  ) => Promise<DatabaseResponse<UserRecord>>;
  updateUserPassword: (
    context: { tenantId: string; userId: string },
    passwordHash: string,
  ) => Promise<DatabaseResponse<UserRecord>>;
  createSession: (
    context: { tenantId: string; userId: string },
    input: { token: string; expiresAt: Date; userPk: string },
  ) => Promise<DatabaseResponse<SessionRecord>>;
  findSessionByToken: (token: string) => Promise<DatabaseResponse<SessionRecord>>;
  deleteSessionByToken: (token: string) => Promise<DatabaseResponse<{ deleted: boolean }>>;
};
