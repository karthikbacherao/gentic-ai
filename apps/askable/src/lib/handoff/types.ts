/**
 * AS-W-2-6-C: Provider-agnostic handoff types.
 * Default callback provider is Twilio.
 */

export type HandoffTelephonyProvider = 'exotel' | 'twilio' | 'auto';

export type HandoffExecuteCallbackInput = {
  customerPhoneE164: string;
  salesPhoneE164: string;
  sessionId?: string;
  siteId?: string;
  whisperText?: string;
  name?: string;
};

export type HandoffExecuteWarmTransferInput = {
  callSid: string;
  sessionId: string;
  siteId: string;
  salesPhoneE164: string;
  whisperText: string;
};

export type HandoffExecuteResult = {
  ok: boolean;
  provider: 'exotel' | 'twilio';
  providerRef?: string;
  error?: string;
};

export interface HandoffTelephonyAdapter {
  readonly provider: 'exotel' | 'twilio';
  initiateSalesCallback(input: HandoffExecuteCallbackInput): Promise<HandoffExecuteResult>;
  executeWarmTransfer?(input: HandoffExecuteWarmTransferInput): Promise<HandoffExecuteResult>;
};
