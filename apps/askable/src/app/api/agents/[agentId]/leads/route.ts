import { NextRequest, NextResponse } from 'next/server';
import { getConversationSummariesByAgentId, getLiveLeadsByAgentId } from '@/lib/conversation-summary';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/agents/[agentId]/leads
 * Return recent conversation summaries (leads) and live in-progress leads for the real-time leads panel.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ agentId: string }> }
): Promise<NextResponse> {
  try {
    const { agentId } = await params;
    if (!agentId?.trim()) {
      return NextResponse.json({ error: 'agentId is required' }, { status: 400 });
    }

    const limit = Math.min(Number(request.nextUrl.searchParams.get('limit')) || 50, 100);
    const [summaries, liveLeads] = await Promise.all([
      getConversationSummariesByAgentId(agentId.trim(), limit),
      getLiveLeadsByAgentId(agentId.trim(), 30),
    ]);

    const completed = summaries.map((s) => ({
      sessionId: s.sessionId,
      summary: s.summary,
      timestamp: s.timestamp,
      duration: s.duration,
      visitorId: s.visitorId,
      visitorInfo: s.visitorInfo,
      phoneNumber: s.phoneNumber,
      conversationType: s.conversationType,
      actionsTaken: s.actionsTaken,
      _live: false as const,
    }));

    const live = liveLeads.map((l) => ({
      sessionId: l.sessionId,
      collectedData: l.collectedData,
      timestamp: l.timestamp,
      _live: true as const,
    }));

    return NextResponse.json({
      data: { completed, live },
    });
  } catch (error) {
    console.error('[agents/[agentId]/leads] Error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch leads', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
