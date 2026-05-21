/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module integrations/admin/scoping-types
 *
 * CMS scoping bundle shape (Design Spec §5.1).
 */

import type { Phase1OperationId } from '../ops/index.js';

export type IntegrationScopingBundle = {
  /** Stable key, e.g. integration.scoping.hubspot.crm */
  key: string;
  vendor: string;
  connectionKind: string;
  title: string;
  steps: string[];
  requiredForOps: Phase1OperationId[];
  antiPatterns: string[];
  docLinks: Array<{ label: string; url: string }>;
};
