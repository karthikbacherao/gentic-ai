import prisma from '@repo/database';

export type WidgetAnalyticsEventType =
  | 'widget_load'
  | 'mic_click'
  | 'session_start'
  | 'session_end'
  | 'connection_error'
  | 'connection_timeout'
  | 'audio_error'
  | string;

export interface CreateWidgetAnalyticsEventInput {
  tenantId: string;
  userId: string;
  askbAgentId?: string | null;
  sessionId?: string | null;
  widgetType: string;
  eventType: WidgetAnalyticsEventType;
  properties?: Record<string, unknown>;
}

/**
 * Persist a single Askable widget analytics event into AskbWidgetAnalyticsEvent.
 * Failures are logged but do not throw, to avoid impacting user-facing flows.
 */
export async function createWidgetAnalyticsEvent(
  input: CreateWidgetAnalyticsEventInput,
): Promise<void> {
  const {
    tenantId,
    userId,
    askbAgentId,
    sessionId,
    widgetType,
    eventType,
    properties,
  } = input;

  try {
    await prisma.askbWidgetAnalyticsEvent.create({
      data: {
        tenantId,
        userId,
        askbAgentId: askbAgentId ?? null,
        sessionId: sessionId ?? null,
        widgetType,
        eventType,
        // Cast to Prisma JSON type; we only ever pass plain JSON-serializable data.
        properties: (properties as any) ?? undefined,
      },
    });
  } catch (error) {
    // Intentionally swallow errors so analytics never break widget flows.
    // eslint-disable-next-line no-console
    console.error('[widget-analytics] Failed to create widget analytics event', {
      error,
      eventType,
      tenantId,
      widgetType,
    });
  }
}

