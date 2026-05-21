/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module integrations/ops/shared/cadence
 *
 * Per-op cadence metadata (Design Spec §6, §10).
 */

export type CadenceMode = `pull_only` | `webhook_capable`;

export interface CadenceContract {
  supportedModes: readonly CadenceMode[];
  /** Hint for profile scheduler UI; real cron lives on IntegrationProfile. */
  defaultCronHint?: string;
  /** Segment used in dedupe key templates for pull jobs. */
  dedupeKeySegment?: string;
}
