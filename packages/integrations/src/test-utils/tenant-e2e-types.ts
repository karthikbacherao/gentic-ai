/**
 * Types for opt-in tenant integration E2E (live vendor HTTP).
 */

import type { Phase1OperationId } from '../ops/phase1-operation-ids.js';

export type TenantOpProbe = {
  connectionId: string;
  vendor: string;
  displayName: string | null;
  opId: Phase1OperationId;
  toolName: string;
  profileContentHash: string;
  connectorVersion: string;
};

export type TenantE2eEnv = {
  allowMutations: boolean;
  emailTo?: string;
  /** Fallback when no vendor-specific CRM id is set. */
  crmExternalId?: string;
  crmExternalIdByVendor?: Partial<
    Record<`hubspot` | `salesforce` | `leadsquared` | `zoho`, string>
  >;
  phoneE164?: string;
  askableTenantToken?: string;
  /** Fallback when no vendor-specific meeting id is set. */
  meetingExternalId?: string;
  meetingExternalIdByVendor?: Partial<Record<`cal_com` | `calendly`, string>>;
  /** After each calendar.meeting.create, run cancel on the same connection with returned id. */
  calendarAutoCancelFromCreate?: boolean;
};

export type TenantE2eProbeResult =
  | {
      probe: TenantOpProbe;
      status: `ok`;
      result: unknown;
    }
  | {
      probe: TenantOpProbe;
      status: `skipped`;
      reason: string;
    }
  | {
      probe: TenantOpProbe;
      status: `failed`;
      error: string;
    };

export type TenantE2eRunReport = {
  tenantId: string;
  configuredProbes: number;
  ok: number;
  skipped: number;
  failed: number;
  results: TenantE2eProbeResult[];
};
