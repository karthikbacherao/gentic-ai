import type { SegmentMetrics, TurnRecord, TurnSegment } from '../types';
import { distribution } from '../utils/stats';

function isToolInvolved(t: TurnRecord): boolean {
  return t.turnType !== 'normal';
}

export function buildSegments(turns: TurnRecord[]): SegmentMetrics[] {
  const all = turns;
  const normal = turns.filter((t) => t.turnType === 'normal');
  const tool = turns.filter((t) => isToolInvolved(t));

  const seg = (
    segment: TurnSegment,
    list: TurnRecord[],
    note?: string
  ): SegmentMetrics => ({
    segment,
    responseFirstByte: distribution(list.map((t) => t.responseFirstByteMs)),
    turnEndToEnd: distribution(list.map((t) => t.turnEndToEndMs)),
    sampleNote: note,
  });

  const out: SegmentMetrics[] = [
    seg('all_turns', all),
    seg('normal_turns', normal, normal.length === 0 ? 'no_normal_turns' : undefined),
    seg(
      'tool_involved_turns',
      tool,
      tool.length === 0 ? 'no_tool_turns' : undefined
    ),
  ];

  return out;
}

export function toolOverheadDeltaMs(turns: TurnRecord[]): number | null {
  const normal = turns.filter((t) => t.turnType === 'normal');
  const tool = turns.filter((t) => t.turnType !== 'normal');
  if (normal.length === 0 || tool.length === 0) return null;
  const nMean =
    normal.reduce((s, t) => s + t.turnEndToEndMs, 0) / normal.length;
  const tMean = tool.reduce((s, t) => s + t.turnEndToEndMs, 0) / tool.length;
  return tMean - nMean;
}
