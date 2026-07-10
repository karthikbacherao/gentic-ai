/**
 * Minimal B9 turn envelope for multimodal WS events (Phase 5).
 */

export type MultimodalChannelType = 'chat' | 'voice' | 'api';

export type InputModality =
  | 'text'
  | 'voice'
  | 'image'
  | 'audio'
  | 'video'
  | 'video_live'
  | 'screen_share'
  | 'workflow';

export type TurnEnvelope = {
  channelType: MultimodalChannelType;
  turnId: string;
  traceCorrelationId: string;
  inputModality: InputModality;
};

const INPUT_MODALITIES = new Set<InputModality>([
  'text',
  'voice',
  'image',
  'audio',
  'video',
  'video_live',
  'screen_share',
  'workflow',
]);

const CHANNEL_TYPES = new Set<MultimodalChannelType>(['chat', 'voice', 'api']);

let correlationCounter = 0;

export function createTraceCorrelationId(turnId: string): string {
  correlationCounter += 1;
  const safeTurn = turnId.trim() || 'turn';
  return `trace_${safeTurn}_${Date.now()}_${correlationCounter}`;
}

export function createTurnEnvelope(params: {
  turnId: string;
  inputModality: InputModality;
  channelType?: MultimodalChannelType;
  traceCorrelationId?: string;
}): TurnEnvelope {
  const turnId = params.turnId.trim();
  if (!turnId) {
    throw new Error('turnId is required');
  }
  if (!INPUT_MODALITIES.has(params.inputModality)) {
    throw new Error(`Invalid inputModality: ${params.inputModality}`);
  }
  const channelType = params.channelType ?? 'chat';
  if (!CHANNEL_TYPES.has(channelType)) {
    throw new Error(`Invalid channelType: ${channelType}`);
  }
  return {
    channelType,
    turnId,
    traceCorrelationId: params.traceCorrelationId?.trim() || createTraceCorrelationId(turnId),
    inputModality: params.inputModality,
  };
}

export function withTurnEnvelope<T extends Record<string, unknown>>(
  message: T,
  envelope: TurnEnvelope,
): T & TurnEnvelope {
  return {
    ...message,
    channelType: envelope.channelType,
    turnId: envelope.turnId,
    traceCorrelationId: envelope.traceCorrelationId,
    inputModality: envelope.inputModality,
  };
}

export function parseTurnEnvelope(value: unknown): TurnEnvelope | null {
  if (!value || typeof value !== 'object') {
    return null;
  }
  const record = value as Record<string, unknown>;
  const channelType = record.channelType;
  const turnId = record.turnId;
  const traceCorrelationId = record.traceCorrelationId;
  const inputModality = record.inputModality;
  if (
    typeof channelType !== 'string' ||
    typeof turnId !== 'string' ||
    typeof traceCorrelationId !== 'string' ||
    typeof inputModality !== 'string'
  ) {
    return null;
  }
  if (
    !CHANNEL_TYPES.has(channelType as MultimodalChannelType) ||
    !INPUT_MODALITIES.has(inputModality as InputModality) ||
    !turnId.trim() ||
    !traceCorrelationId.trim()
  ) {
    return null;
  }
  return {
    channelType: channelType as MultimodalChannelType,
    turnId: turnId.trim(),
    traceCorrelationId: traceCorrelationId.trim(),
    inputModality: inputModality as InputModality,
  };
}

export function isValidInputModality(value: string): value is InputModality {
  return INPUT_MODALITIES.has(value as InputModality);
}
