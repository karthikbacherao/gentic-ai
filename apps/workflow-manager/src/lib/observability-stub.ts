/** Phase 1 stub — replace with Supabase + Redis reads. */
export function getObservabilitySummaryStub() {
  return {
    phase: 1,
    workflowInstances: {
      total: 0,
      running: 0,
      failed: 0,
      awaitingHuman: 0,
      note: 'Stub — connect to WM persistence (Supabase) when engine lands.',
    },
    queues: {
      completionDepth: null,
      retryDepth: null,
      note: 'Stub — connect to Redis control channels per WM spec §1.6 D7.',
    },
    generatedAt: new Date().toISOString(),
  };
}
