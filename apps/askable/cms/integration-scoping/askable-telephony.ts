import type { IntegrationScopingBundle } from '@repo/integrations/admin';

/** integration.scoping.askable.telephony */
export const askableTelephonyScoping: IntegrationScopingBundle = {
  key: `integration.scoping.askable.telephony`,
  vendor: `askable`,
  connectionKind: `telephony`,
  title: `Askable telephony — internal tenant token`,
  steps: [
    `Gentic Admin → Askable → Telephony → issue tenant-scoped token`,
    `Bind token to this tenant only; rotate via Replace key`,
    `Do not reuse tokens across tenants`,
  ],
  requiredForOps: [`phone.call.trigger`, `phone.transcription.accept`],
  antiPatterns: [
    `Platform-wide telephony admin tokens in tenant connections`,
    `Embedding tokens in client-side widget bundles`,
  ],
  docLinks: [
    {
      label: `Askable Platform Phase 1 build plan §H`,
      url: `/askable/docs/architecture-voice-led-agents/Askable-Platform-Phase-1-Build-Plan.md`,
    },
  ],
};
