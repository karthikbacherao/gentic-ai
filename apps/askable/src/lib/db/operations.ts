// App-level DB operations for Askable app, built on @repo/lib services
import { cache } from 'react';
import { db, dbOperation, type QueryOptions } from '@repo/lib/services';

export type AskbTableName =
  | 'askb-websites'
  | 'askb-knowledge-sources'
  | 'askb-agents'
  | 'askb-settings'
  | 'askb-user-roles'
  | 'askb-discovered-urls';

export const askbDb = db;

export const askbWebsites = {
  create: cache(async (data: any, headers?: Record<string, string>) => {
    return dbOperation('create', 'askb-websites', { data }, headers);
  }),
  list: cache(async (options?: QueryOptions, headers?: Record<string, string>) => {
    return dbOperation<any[]>('list', 'askb-websites', options, headers);
  }),
};

export const askbKnowledgeSources = {
  create: cache(async (data: any, headers?: Record<string, string>) => {
    return dbOperation('create', 'askb-knowledge-sources', { data }, headers);
  }),
  update: cache(async (id: string, data: any, headers?: Record<string, string>) => {
    return dbOperation('update', 'askb-knowledge-sources', { where: { id }, data }, headers);
  }),
  list: cache(async (options?: QueryOptions, headers?: Record<string, string>) => {
    return dbOperation<any[]>('list', 'askb-knowledge-sources', options, headers);
  }),
};

export const askbDiscoveredUrls = {
  create: cache(async (data: any, headers?: Record<string, string>) => {
    return dbOperation('create', 'askb-discovered-urls', { data }, headers);
  }),
  update: cache(async (id: string, data: any, headers?: Record<string, string>) => {
    return dbOperation('update', 'askb-discovered-urls', { where: { id }, data }, headers);
  }),
  list: cache(async (options?: QueryOptions, headers?: Record<string, string>) => {
    return dbOperation<any[]>('list', 'askb-discovered-urls', options, headers);
  }),
};

export const askbAgents = {
  create: cache(async (data: any, headers?: Record<string, string>) => {
    return dbOperation('create', 'askb-agents', { data }, headers);
  }),
  update: cache(async (id: string, data: any, headers?: Record<string, string>) => {
    return dbOperation('update', 'askb-agents', { where: { id }, data }, headers);
  }),
  list: cache(async (options?: QueryOptions, headers?: Record<string, string>) => {
    return dbOperation<any[]>('list', 'askb-agents', options, headers);
  }),
};

export const askbSettings = {
  upsert: cache(async (key: string, value: any, headers?: Record<string, string>) => {
    return dbOperation('upsert', 'askb-settings', { where: { key }, data: { key, value } }, headers);
  }),
  list: cache(async (options?: QueryOptions, headers?: Record<string, string>) => {
    return dbOperation<any[]>('list', 'askb-settings', options, headers);
  }),
};
