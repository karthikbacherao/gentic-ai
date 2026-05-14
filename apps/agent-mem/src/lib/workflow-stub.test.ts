import { beforeEach, describe, expect, it, vi } from 'vitest';

const wmMocks = vi.hoisted(() => ({
  ensureWorkflowManagerMemoryDefinitionRegisteredIfConfigured: vi.fn().mockResolvedValue(true),
  startWorkflowManagerMemoryEventDurableLifecycleIfConfigured: vi.fn(),
  isAgentMemWmAutoCompleteMemIngestStepEnabled: vi.fn(() => false),
  getAgentMemWmMemIngestStepId: vi.fn(() => 'ingest_event'),
  postWorkflowManagerStepCompletedIfConfigured: vi.fn().mockResolvedValue(true),
  resolveWmTenantId: vi.fn((t?: string | null) => t?.trim() || 'tenant-default'),
  isAgentMemWorkflowManagerBaseUrlConfigured: vi.fn(() => false),
  isAgentMemWorkflowSkipRuntimeWhenWmConfigured: vi.fn(() => false),
  isAgentMemWorkflowSkipWebhookWhenWmConfigured: vi.fn(() => false),
  isAgentMemWorkflowWmStrictEgressEnabled: vi.fn(() => false),
}));

vi.mock('./workflow-manager-client', () => ({
  ensureWorkflowManagerMemoryDefinitionRegisteredIfConfigured: wmMocks.ensureWorkflowManagerMemoryDefinitionRegisteredIfConfigured,
  startWorkflowManagerMemoryEventDurableLifecycleIfConfigured: wmMocks.startWorkflowManagerMemoryEventDurableLifecycleIfConfigured,
  isAgentMemWmAutoCompleteMemIngestStepEnabled: wmMocks.isAgentMemWmAutoCompleteMemIngestStepEnabled,
  getAgentMemWmMemIngestStepId: wmMocks.getAgentMemWmMemIngestStepId,
  postWorkflowManagerStepCompletedIfConfigured: wmMocks.postWorkflowManagerStepCompletedIfConfigured,
  resolveWmTenantId: wmMocks.resolveWmTenantId,
  isAgentMemWorkflowManagerBaseUrlConfigured: wmMocks.isAgentMemWorkflowManagerBaseUrlConfigured,
  isAgentMemWorkflowSkipRuntimeWhenWmConfigured: wmMocks.isAgentMemWorkflowSkipRuntimeWhenWmConfigured,
  isAgentMemWorkflowSkipWebhookWhenWmConfigured: wmMocks.isAgentMemWorkflowSkipWebhookWhenWmConfigured,
  isAgentMemWorkflowWmStrictEgressEnabled: wmMocks.isAgentMemWorkflowWmStrictEgressEnabled,
}));

const runtimeMock = vi.hoisted(() => ({
  startAgentRuntimeWorkflowEventIfConfigured: vi.fn().mockResolvedValue(false),
}));

vi.mock('./workflow-runtime-client', () => ({
  startAgentRuntimeWorkflowEventIfConfigured: runtimeMock.startAgentRuntimeWorkflowEventIfConfigured,
}));

const webhookMock = vi.hoisted(() => ({
  postWorkflowWebhookIfConfigured: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('./workflow-webhook-client', () => ({
  postWorkflowWebhookIfConfigured: webhookMock.postWorkflowWebhookIfConfigured,
}));

import { enqueueMemAddedAfterWrite } from './workflow-stub';

describe('workflow-stub (W14 egress)', () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
    wmMocks.ensureWorkflowManagerMemoryDefinitionRegisteredIfConfigured.mockClear();
    wmMocks.startWorkflowManagerMemoryEventDurableLifecycleIfConfigured.mockReset();
    wmMocks.isAgentMemWmAutoCompleteMemIngestStepEnabled.mockReset().mockReturnValue(false);
    wmMocks.postWorkflowManagerStepCompletedIfConfigured.mockClear();
    wmMocks.isAgentMemWorkflowManagerBaseUrlConfigured.mockReset().mockReturnValue(false);
    wmMocks.isAgentMemWorkflowSkipRuntimeWhenWmConfigured.mockReset().mockReturnValue(false);
    wmMocks.isAgentMemWorkflowSkipWebhookWhenWmConfigured.mockReset().mockReturnValue(false);
    wmMocks.isAgentMemWorkflowWmStrictEgressEnabled.mockReset().mockReturnValue(false);
    runtimeMock.startAgentRuntimeWorkflowEventIfConfigured.mockClear().mockResolvedValue(false);
    webhookMock.postWorkflowWebhookIfConfigured.mockClear();
  });

  it('pre-registers definition then starts WM; on accept skips runtime and webhook', async () => {
    wmMocks.startWorkflowManagerMemoryEventDurableLifecycleIfConfigured.mockResolvedValue({
      configured: true,
      accepted: true,
      attempts: 1,
      instanceId: 'inst-1',
    });
    await enqueueMemAddedAfterWrite({
      eventType: 'mem.node.added',
      tenantId: 't1',
      userId: 'u1',
      nodeId: '11111111-1111-4111-8111-111111111111',
      spaceName: 's',
      nodeType: 'text',
      schemaVersion: '1',
    });
    expect(wmMocks.ensureWorkflowManagerMemoryDefinitionRegisteredIfConfigured).toHaveBeenCalledWith('t1');
    expect(runtimeMock.startAgentRuntimeWorkflowEventIfConfigured).not.toHaveBeenCalled();
    expect(webhookMock.postWorkflowWebhookIfConfigured).not.toHaveBeenCalled();
  });

  it('posts STEP_COMPLETED when WM accepts and auto-complete is enabled', async () => {
    wmMocks.isAgentMemWmAutoCompleteMemIngestStepEnabled.mockReturnValue(true);
    wmMocks.startWorkflowManagerMemoryEventDurableLifecycleIfConfigured.mockResolvedValue({
      configured: true,
      accepted: true,
      attempts: 1,
      instanceId: 'inst-ac',
    });
    await enqueueMemAddedAfterWrite({
      eventType: 'mem.node.added',
      tenantId: 't1',
      userId: 'u1',
      nodeId: '22222222-2222-4222-8222-222222222222',
      spaceName: 's',
      nodeType: 'text',
      schemaVersion: '1',
    });
    expect(wmMocks.postWorkflowManagerStepCompletedIfConfigured).toHaveBeenCalledWith(
      expect.objectContaining({
        tenantId: 't1',
        instanceId: 'inst-ac',
        stepId: 'ingest_event',
        completionDedupeKey: 'agent-mem-wm-ingest-auto:inst-ac:ingest_event',
      }),
    );
    expect(runtimeMock.startAgentRuntimeWorkflowEventIfConfigured).not.toHaveBeenCalled();
  });

  it('strict mode skips runtime and webhook when WM is configured but start not accepted', async () => {
    wmMocks.isAgentMemWorkflowWmStrictEgressEnabled.mockReturnValue(true);
    wmMocks.isAgentMemWorkflowManagerBaseUrlConfigured.mockReturnValue(true);
    wmMocks.startWorkflowManagerMemoryEventDurableLifecycleIfConfigured.mockResolvedValue({
      configured: true,
      accepted: false,
      attempts: 3,
    });
    await enqueueMemAddedAfterWrite({
      eventType: 'mem.node.added',
      tenantId: 't1',
      userId: 'u1',
      nodeId: '11111111-1111-4111-8111-111111111111',
      spaceName: 's',
      nodeType: 'text',
      schemaVersion: '1',
    });
    expect(runtimeMock.startAgentRuntimeWorkflowEventIfConfigured).not.toHaveBeenCalled();
    expect(webhookMock.postWorkflowWebhookIfConfigured).not.toHaveBeenCalled();
  });

  it('falls back to runtime then webhook when WM does not accept and strict is off', async () => {
    wmMocks.startWorkflowManagerMemoryEventDurableLifecycleIfConfigured.mockResolvedValue({
      configured: true,
      accepted: false,
      attempts: 1,
    });
    runtimeMock.startAgentRuntimeWorkflowEventIfConfigured.mockResolvedValueOnce(false);
    await enqueueMemAddedAfterWrite({
      eventType: 'mem.node.added',
      tenantId: 't1',
      userId: 'u1',
      nodeId: '11111111-1111-4111-8111-111111111111',
      spaceName: 's',
      nodeType: 'text',
      schemaVersion: '1',
    });
    expect(runtimeMock.startAgentRuntimeWorkflowEventIfConfigured).toHaveBeenCalled();
    expect(webhookMock.postWorkflowWebhookIfConfigured).toHaveBeenCalled();
  });
});
