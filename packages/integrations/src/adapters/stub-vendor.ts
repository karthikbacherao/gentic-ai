/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module integrations/adapters/stub-vendor
 *
 * Placeholder L7 handlers for vendors not fully implemented in Phase 1.
 */

import type { AdapterHandler, Phase1AdapterHandlers } from './contracts.js';
import {
  ADAPTER_KEY_ACCEPT_TRANSCRIPTION,
  ADAPTER_KEY_CANCEL_MEETING,
  ADAPTER_KEY_CREATE_MEETING,
  ADAPTER_KEY_LIST_CONTACTS,
  ADAPTER_KEY_PATCH_CONTACT,
  ADAPTER_KEY_SEND_EMAIL,
  ADAPTER_KEY_TRIGGER_CALL,
} from './contracts.js';
import { IntegrationVendorNotImplementedError } from './errors.js';
import type { IntegrationRunContext } from '../runner/contracts.js';

function stub<TInput>(
  vendor: string,
  adapterKey: string,
): AdapterHandler<TInput, never> {
  return async (
    _ctx: IntegrationRunContext<TInput>,
    _input: TInput,
  ): Promise<never> => {
    throw new IntegrationVendorNotImplementedError(vendor, adapterKey);
  };
}

/**
 * Registers all Phase 1 adapter keys as not-implemented stubs.
 *
 * @param vendor - Connection vendor string.
 */
export function createStubVendorHandlers(
  vendor: string,
): Phase1AdapterHandlers {

  return {
    listContactsRaw: stub(vendor, ADAPTER_KEY_LIST_CONTACTS),
    patchContactRaw: stub(vendor, ADAPTER_KEY_PATCH_CONTACT),
    sendEmailRaw: stub(vendor, ADAPTER_KEY_SEND_EMAIL),
    createMeetingRaw: stub(vendor, ADAPTER_KEY_CREATE_MEETING),
    cancelMeetingRaw: stub(vendor, ADAPTER_KEY_CANCEL_MEETING),
    triggerCallRaw: stub(vendor, ADAPTER_KEY_TRIGGER_CALL),
    acceptTranscriptionRaw: stub(vendor, ADAPTER_KEY_ACCEPT_TRANSCRIPTION),
  };

}
