export type SecurityContext = {
  tenantId: string;
  userId: string;
  role?: string;
};

export type DatabaseResponse<T = unknown> = {
  success: boolean;
  data?: T;
  error?: string;
};

export type StarterUserRecord = {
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

export type StarterSessionRecord = {
  id: string;
  tenantId: string;
  userId: string;
  userPk: string;
  token: string;
  expiresAt: string;
  createdAt: string;
};

export type StarterItemRecord = {
  id: string;
  tenantId: string;
  userId: string;
  title: string;
  status: string;
  createdAt: string;
  updatedAt: string;
};

export type DatabaseService = {
  createUser(
    context: SecurityContext,
    input: { email: string; name: string; passwordHash: string; role?: string },
  ): Promise<DatabaseResponse<StarterUserRecord>>;
  /** Used to self-heal demo users seeded with a broken custom scrypt hash. */
  updateUserPasswordHash(
    context: Pick<SecurityContext, 'tenantId'>,
    email: string,
    passwordHash: string,
  ): Promise<DatabaseResponse<StarterUserRecord>>;
  findUserByEmail(
    context: Pick<SecurityContext, 'tenantId'>,
    email: string,
  ): Promise<DatabaseResponse<StarterUserRecord>>;
  findUserByUserId(context: SecurityContext): Promise<DatabaseResponse<StarterUserRecord>>;
  createSession(
    context: SecurityContext,
    input: { token: string; expiresAt: Date; userPk: string },
  ): Promise<DatabaseResponse<StarterSessionRecord>>;
  findSessionByToken(token: string): Promise<DatabaseResponse<StarterSessionRecord>>;
  deleteSessionByToken(token: string): Promise<DatabaseResponse<{ ok: true }>>;
  listItems(context: Pick<SecurityContext, 'tenantId'>): Promise<DatabaseResponse<StarterItemRecord[]>>;
  createItem(
    context: SecurityContext,
    input: { id: string; title: string; status: string },
  ): Promise<DatabaseResponse<StarterItemRecord>>;
  updateItem(
    context: Pick<SecurityContext, 'tenantId'>,
    id: string,
    patch: { title?: string; status?: string },
  ): Promise<DatabaseResponse<StarterItemRecord>>;
  deleteItem(context: Pick<SecurityContext, 'tenantId'>, id: string): Promise<DatabaseResponse<{ ok: true }>>;
};
