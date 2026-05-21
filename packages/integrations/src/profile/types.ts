/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module integrations/profile/types
 */

import type { Phase1OperationId } from '../ops/index.js';

export type ProfileOpConfigInput = {
  opId: Phase1OperationId | string;
  fieldMap?: Record<string, unknown>;
  filters?: Record<string, unknown> | null;
  writeAllowlist?: string[] | null;
};

export type ProfileSaveInput = {
  cron?: string | null;
  timeZone?: string | null;
  dedupeKeyTemplate?: string | null;
  connectorVersion: string;
  opConfigs: ProfileOpConfigInput[];
};

export type ProfileSaveResult = {
  profileContentHash: string;
  connectorVersion: string;
};
