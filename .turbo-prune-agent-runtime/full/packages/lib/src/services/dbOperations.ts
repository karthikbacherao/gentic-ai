// Reusable database operations helpers for apps
// Provides a generic fetch-based client that talks to /api/db/ops

export type DatabaseOperationType = 'create' | 'read' | 'update' | 'delete' | 'list' | 'upsert';

export interface DatabaseResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  metadata?: {
    totalCount?: number;
    page?: number;
    pageSize?: number;
    hasMore?: boolean;
  };
}

export interface QueryOptions {
  where?: any;
  include?: any;
  orderBy?: any;
  take?: number;
  skip?: number;
  data?: any;
  updateData?: any; // for upsert
}

// Base API URL for database operations - handle both server and client environments
export const getApiBase = (): string => {
  if (typeof window === 'undefined') {
    // Server-side: use the current origin or environment variable
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || process.env.VERCEL_URL || 'http://localhost:3000';
    return `${baseUrl}/api/db/ops`;
  }
  return '/api/db/ops';
};

// Check if we're in build mode
export const isBuildTime = (): boolean => {
  return process.env.NODE_ENV === 'production' &&
    (process.env.NEXT_PHASE === 'phase-production-build' ||
     process.env.NEXT_PHASE === 'phase-production-optimize');
};

// Generic operation invoker
export async function dbOperation<T = any>(
  operation: DatabaseOperationType,
  table: string,
  options: QueryOptions = {},
  headers?: Record<string, string>
): Promise<T> {
  if (isBuildTime()) {
    return [] as T;
  }
  const API_BASE = getApiBase();
  console.log('Making DB operation request to:', API_BASE);
  // If no headers provided on the client, try to hydrate from localStorage session
  let effectiveHeaders: Record<string, string> | undefined = headers;
  if (!effectiveHeaders && typeof window !== 'undefined') {
    try {
      const authRaw = window.localStorage.getItem('auth');
      if (authRaw) {
        const auth = JSON.parse(authRaw);
        const token: string | undefined = auth?.session?.access_token;
        if (token) {
          effectiveHeaders = { Authorization: `Bearer ${token}` };
        }
      }
    } catch {}
  }
  console.log('Headers:', effectiveHeaders);
  
  const response = await fetch(API_BASE, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(effectiveHeaders || {}),
    },
    body: JSON.stringify({
      operation,
      table,
      ...options,
    }),
  });

  if (!response.ok) {
    let errorText: string | undefined;
    try {
      const e = await response.json();
      errorText = e?.error;
    } catch {}
    throw new Error(errorText || `Database operation failed: ${response.status}`);
  }

  const result: DatabaseResponse<T> = await response.json();
  if (!result.success) {
    throw new Error(result.error || 'Database operation failed');
  }
  return result.data as T;
}

// Fluent select builder: db.select().from(table).where(...).include(...).orderBy(...).take(...).skip(...).all()
export interface DatabaseSelect {
  select: (headers?: Record<string, string>) => {
    from: (table: string) => DatabaseFrom;
  };
}

export interface DatabaseFrom {
  where: (conditions: any) => DatabaseWhere;
  all: () => Promise<any[]>;
}

export interface DatabaseWhere {
  include: (relations: any) => DatabaseInclude;
  all: () => Promise<any[]>;
}

export interface DatabaseInclude {
  orderBy: (sort: any) => DatabaseOrderBy;
  all: () => Promise<any[]>;
}

export interface DatabaseOrderBy {
  take: (limit: number) => DatabaseTake;
  all: () => Promise<any[]>;
}

export interface DatabaseTake {
  skip: (offset: number) => DatabaseSkip;
  all: () => Promise<any[]>;
}

export interface DatabaseSkip {
  all: () => Promise<any[]>;
}

export const db: DatabaseSelect = {
  select: (headers?: Record<string, string>) => ({
    from: (table: string): DatabaseFrom => ({
      where: (conditions: any): DatabaseWhere => ({
        include: (relations: any): DatabaseInclude => ({
          orderBy: (sort: any): DatabaseOrderBy => ({
            take: (limit: number): DatabaseTake => ({
              skip: (offset: number): DatabaseSkip => ({
                all: () => dbOperation('list', table, { where: conditions, include: relations, orderBy: sort, take: limit, skip: offset }, headers),
              }),
              all: () => dbOperation('list', table, { where: conditions, include: relations, orderBy: sort, take: limit }, headers),
            }),
            all: () => dbOperation('list', table, { where: conditions, include: relations, orderBy: sort }, headers),
          }),
          all: () => dbOperation('list', table, { where: conditions, include: relations }, headers),
        }),
        all: () => dbOperation('list', table, { where: conditions }, headers),
      }),
      all: () => dbOperation('list', table, {}, headers),
    }),
  }),
};
