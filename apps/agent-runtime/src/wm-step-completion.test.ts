import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./config.js', () => ({
  config: {
    workflowManagerBaseUrl: 'http://wm.test',
    workflowManagerBearer: 'bearer-test',
  },
}));

import { maybePostWorkflowManagerStepCompletedAfterMemJob } from './wm-step-completion.js';

describe('maybePostWorkflowManagerStepCompletedAfterMemJob (W14)', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        text: async () => '{}',
      }),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('no-ops when wmStepCompletion is absent', async () => {
    await maybePostWorkflowManagerStepCompletedAfterMemJob({ foo: 1 });
    expect(fetch).not.toHaveBeenCalled();
  });

  it('POSTs workflow-completions when wmStepCompletion is valid', async () => {
    await maybePostWorkflowManagerStepCompletedAfterMemJob({
      wmStepCompletion: {
        tenantId: 'ten-1',
        instanceId: 'inst-99',
        stepId: 'ingest_event',
        completionDedupeKey: 'custom-dedupe',
        correlationId: 'corr-1',
      },
    });
    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, init] = (fetch as ReturnType<typeof vi.fn>).mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://wm.test/api/v1/workflow-completions');
    expect(init.method).toBe('POST');
    const headers = new Headers(init.headers as HeadersInit);
    expect(headers.get('Authorization')).toBe('Bearer bearer-test');
    expect(headers.get('X-Correlation-Id')).toBe('corr-1');
    const body = JSON.parse(String(init.body)) as Record<string, unknown>;
    expect(body).toMatchObject({
      tenantId: 'ten-1',
      instanceId: 'inst-99',
      type: 'STEP_COMPLETED',
      stepId: 'ingest_event',
      actorType: 'executor',
      executionStatus: 'succeeded',
      completionDedupeKey: 'custom-dedupe',
    });
  });

  it('ignores wmStepCompletion when required ids are empty', async () => {
    await maybePostWorkflowManagerStepCompletedAfterMemJob({
      wmStepCompletion: { tenantId: '', instanceId: 'x', stepId: 'y' },
    });
    expect(fetch).not.toHaveBeenCalled();
  });
});
