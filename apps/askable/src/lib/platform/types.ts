/** Gentic platform services exposed under `/api/platform/*`. */
export const PLATFORM_SERVICES = [
  'login',
  'db',
  'memory',
  'agent',
  'workflow',
  'knowledge',
] as const;

export type PlatformService = (typeof PLATFORM_SERVICES)[number];

export type PlatformTenantRecord = {
  tenantId: string;
  schemaName: string;
  ownerUserId: string;
  label: string;
  services: PlatformService[];
  createdAt: string;
};

export type PlatformAccessContext = {
  tenantId: string;
  schemaName: string;
  userId: string;
  email?: string;
  role?: string;
  services: PlatformService[];
  tokenId: string;
};

export type ProvisionTenantInput = {
  label?: string;
  services: PlatformService[];
  ownerUserId: string;
  ownerEmail?: string;
  siteRootUrl?: string;
  domain?: string;
  /** Optional product tenant id (e.g. gentic-starter). Defaults to a minted askable-* id. */
  tenantId?: string;
  /** Optional Postgres schema. Defaults from tenant id (askable-* → public). */
  pgSchema?: string;
};

export type ProvisionTenantResult = {
  tenant: PlatformTenantRecord;
  accessToken: string;
  expiresAt: string;
};
