'use client';

/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module askable/dev/avatar/AvatarDemoClient
 *
 * Client UI bridging Askable voice audio into a Protoface avatar canvas.
 */

import * as React from 'react';
import GraphicEqRoundedIcon from '@mui/icons-material/GraphicEqRounded';
import MicRoundedIcon from '@mui/icons-material/MicRounded';
import StopRoundedIcon from '@mui/icons-material/StopRounded';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { askableAvatarDemoContent as content } from '@/cms/askable-avatar-demo';
import {
  ProtofaceBrowserRelay,
  type ProtofaceRelayCredentials,
} from '@/lib/protoface/browser-relay';
import { AskableWSWidgetComponent, type WidgetState } from '@/widget/askable-ws';

type DemoStatus = 'idle' | 'connecting' | 'ready' | 'listening' | 'thinking' | 'speaking' | 'ended';

type AvatarDemoClientProps = {
  agentId: string;
  avatarId: string;
};

type MicApi = {
  handleMicClick: () => void;
  disconnect: () => void;
};

function buildFingerprint(): string {
  const input = [
    navigator.userAgent,
    navigator.language,
    Intl.DateTimeFormat().resolvedOptions().timeZone,
    `${window.screen.width}x${window.screen.height}`,
  ].join('|');
  let hash = 0;
  for (let index = 0; index < input.length; index += 1) {
    hash = (hash << 5) - hash + input.charCodeAt(index);
    hash |= 0;
  }
  return `avatar-${Math.abs(hash).toString(36)}`;
}

function statusLabel(status: DemoStatus): string {
  if (status === 'connecting') return content.connectingLabel;
  if (status === 'listening') return content.listeningLabel;
  if (status === 'thinking') return content.thinkingLabel;
  if (status === 'speaking') return content.speakingLabel;
  if (status === 'ended') return content.endedLabel;
  return content.readyLabel;
}

export default function AvatarDemoClient({ agentId, avatarId }: AvatarDemoClientProps) {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const relayRef = React.useRef<ProtofaceBrowserRelay | null>(null);
  const micApiRef = React.useRef<MicApi | null>(null);
  const pendingMicStartRef = React.useRef(false);
  const protofaceSessionIdRef = React.useRef<string | null>(null);

  const [status, setStatus] = React.useState<DemoStatus>('idle');
  const [error, setError] = React.useState<string | null>(null);
  const [wsUrl, setWsUrl] = React.useState('');
  const [askableSessionId, setAskableSessionId] = React.useState('');
  const [micApi, setMicApi] = React.useState<MicApi | null>(null);

  const resizeCanvas = React.useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(rect.width * ratio));
    canvas.height = Math.max(1, Math.round(rect.height * ratio));
  }, []);

  React.useEffect(() => {
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    return () => window.removeEventListener('resize', resizeCanvas);
  }, [resizeCanvas]);

  const endProtofaceSession = React.useCallback((sessionId: string | null) => {
    if (!sessionId) return;
    void fetch('/api/dev/avatar/session', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId }),
      keepalive: true,
    });
  }, []);

  const stop = React.useCallback(() => {
    pendingMicStartRef.current = false;
    micApiRef.current?.disconnect();
    micApiRef.current = null;
    relayRef.current?.close();
    relayRef.current = null;
    endProtofaceSession(protofaceSessionIdRef.current);
    protofaceSessionIdRef.current = null;
    setMicApi(null);
    setWsUrl('');
    setAskableSessionId('');
    setStatus('ended');
  }, [endProtofaceSession]);

  React.useEffect(() => {
    return () => {
      micApiRef.current?.disconnect();
      relayRef.current?.close();
      endProtofaceSession(protofaceSessionIdRef.current);
    };
  }, [endProtofaceSession]);

  const start = React.useCallback(async () => {
    if (!canvasRef.current || status === 'connecting') return;

    setError(null);
    setStatus('connecting');
    let createdSessionId: string | null = null;

    try {
      const avatarResponse = await fetch('/api/dev/avatar/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ avatarId, agentId, maxDurationSeconds: 300 }),
      });
      const avatarData = (await avatarResponse.json().catch(() => ({}))) as
        | (ProtofaceRelayCredentials & { error?: string })
        | { error?: string };
      if (!avatarResponse.ok || !('sessionId' in avatarData)) {
        throw new Error(avatarData.error || `Avatar session failed (${avatarResponse.status})`);
      }

      createdSessionId = avatarData.sessionId;
      protofaceSessionIdRef.current = avatarData.sessionId;
      const relay = new ProtofaceBrowserRelay(avatarData, {
        canvas: canvasRef.current,
        playAudio: true,
        onError: (message) => setError(message),
      });
      relayRef.current = relay;
      await relay.connect();

      const askableResponse = await fetch('/api/playground/ws-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          siteId: agentId,
          fingerprint: buildFingerprint(),
          language: 'en',
          playground: {
            language: 'en',
            agentKind: 'Protoface avatar demo',
            agentVersionLabel: 'protoface-phase-a',
            agentIdLabel: agentId,
            thinkingDepth: 'balanced',
            vadMode: 'server_auto',
            enableNr: true,
            // Avatar speech reaches the speakers later than the proxy's own turn timing
            // (relay round trip + Protoface render), so keep server VAD closer to the
            // website widget defaults and hold the barge-in guard longer. Aggressive
            // playground tuning made the avatar's own audio and room noise open new
            // user turns mid-sentence.
            userSpeechSensitivity: 'medium',
            allowInterruptions: true,
            interruptionSensitivity: 20,
            continueAfterFalseInterruption: true,
            pauseCommitMs: 1100,
          },
        }),
      });
      const askableData = (await askableResponse.json().catch(() => ({}))) as {
        wsUrl?: string;
        sessionId?: string;
        error?: string;
      };
      if (!askableResponse.ok || !askableData.wsUrl || !askableData.sessionId) {
        throw new Error(askableData.error || `Askable session failed (${askableResponse.status})`);
      }

      pendingMicStartRef.current = true;
      setWsUrl(askableData.wsUrl);
      setAskableSessionId(askableData.sessionId);
      setStatus('ready');
    } catch (caught) {
      relayRef.current?.close();
      relayRef.current = null;
      endProtofaceSession(createdSessionId);
      protofaceSessionIdRef.current = null;
      setStatus('idle');
      setError(caught instanceof Error ? caught.message : 'Unable to start avatar demo');
    }
  }, [agentId, avatarId, endProtofaceSession, status]);

  const handleWidgetState = React.useCallback((state: WidgetState) => {
    if (!state.isConnected && !state.isRecording) {
      return;
    }
    if (state.isSpeaking || state.displayState === 'Agent speaking...') {
      setStatus('speaking');
    } else if (state.displayState === 'Thinking...') {
      setStatus('thinking');
    } else if (state.isRecording || state.displayState === 'Listening') {
      setStatus('listening');
    } else {
      setStatus('ready');
    }
  }, []);

  const handleMicApiReady = React.useCallback((api: MicApi) => {
    micApiRef.current = api;
    setMicApi(api);
  }, []);

  // Deferred so React's development double-mount cancels the pending start instead of
  // opening a voice socket that the throwaway mount immediately closes.
  React.useEffect(() => {
    if (!micApi || !pendingMicStartRef.current) {
      return;
    }
    const timer = window.setTimeout(() => {
      pendingMicStartRef.current = false;
      micApi.handleMicClick();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [micApi]);

  const isActive = Boolean(wsUrl && askableSessionId);
  const isConnecting = status === 'connecting';

  return (
    <Box
      sx={{
        minHeight: '100vh',
        background:
          'radial-gradient(circle at 20% 10%, rgba(124, 58, 237, 0.18), transparent 34%), #080b14',
        color: 'common.white',
        py: { xs: 3, md: 6 },
      }}
    >
      <Container maxWidth="lg">
        <Stack spacing={3}>
          <Stack spacing={1}>
            <Typography variant="overline" sx={{ color: '#a78bfa', fontWeight: 800 }}>
              {content.eyebrow}
            </Typography>
            <Typography variant="h3" sx={{ fontWeight: 800, maxWidth: 760 }}>
              {content.title}
            </Typography>
            <Typography sx={{ color: 'rgba(255,255,255,0.68)', maxWidth: 680 }}>
              {content.description}
            </Typography>
          </Stack>

          {error && <Alert severity="error">{error}</Alert>}

          <Paper
            elevation={0}
            sx={{
              overflow: 'hidden',
              bgcolor: '#101522',
              border: '1px solid rgba(255,255,255,0.12)',
              borderRadius: 4,
            }}
          >
            <Box
              sx={{
                position: 'relative',
                minHeight: { xs: 440, md: 620 },
                bgcolor: '#090d17',
              }}
            >
              <canvas
                ref={canvasRef}
                aria-label={`${content.avatarLabel} ${avatarId}`}
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
              />

              {!isActive && status !== 'speaking' && (
                <Stack
                  alignItems="center"
                  justifyContent="center"
                  spacing={2}
                  sx={{ position: 'absolute', inset: 0, bgcolor: 'rgba(8,11,20,0.62)' }}
                >
                  {isConnecting ? (
                    <CircularProgress sx={{ color: '#a78bfa' }} />
                  ) : (
                    <GraphicEqRoundedIcon sx={{ fontSize: 64, color: '#a78bfa' }} />
                  )}
                  <Typography sx={{ color: 'rgba(255,255,255,0.72)' }}>
                    {statusLabel(status)}
                  </Typography>
                </Stack>
              )}

              <Stack
                direction="row"
                spacing={1}
                sx={{ position: 'absolute', top: 18, left: 18 }}
              >
                <Chip label={`${content.agentLabel}: ${agentId}`} color="secondary" />
                <Chip
                  label={`${content.avatarLabel}: ${avatarId}`}
                  sx={{ bgcolor: 'rgba(15,23,42,0.78)', color: 'white' }}
                />
              </Stack>

            </Box>

            <Stack
              direction="row"
              spacing={1.5}
              alignItems="center"
              justifyContent="center"
              sx={{
                minHeight: 80,
                px: 2,
                py: 1.5,
                bgcolor: 'rgba(15,23,42,0.96)',
                borderTop: '1px solid rgba(255,255,255,0.12)',
              }}
            >
              <Chip
                size="small"
                label={statusLabel(status)}
                color={status === 'speaking' ? 'secondary' : status === 'listening' ? 'success' : 'default'}
              />
              {isActive ? (
                <Button
                  color="error"
                  variant="contained"
                  startIcon={<StopRoundedIcon />}
                  onClick={stop}
                  sx={{ borderRadius: 99 }}
                >
                  {content.stopLabel}
                </Button>
              ) : (
                <Button
                  variant="contained"
                  startIcon={<MicRoundedIcon />}
                  onClick={() => void start()}
                  disabled={isConnecting}
                  sx={{ borderRadius: 99 }}
                >
                  {content.startLabel}
                </Button>
              )}
            </Stack>
          </Paper>

          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)' }}>
            {content.browserNote}
          </Typography>
        </Stack>

        {isActive && (
          <AskableWSWidgetComponent
            language="en"
            wsUrl={wsUrl}
            sessionId={askableSessionId}
            onStateChange={handleWidgetState}
            onMicApiReady={handleMicApiReady}
            onAgentAudioChunk={(audio, sampleRate) =>
              relayRef.current?.sendAskableAudio(audio, sampleRate)
            }
            onAgentAudioEnd={() => relayRef.current?.flush()}
            onAgentInterrupt={() => relayRef.current?.interrupt()}
            playAgentAudio={false}
            initialConnected
          />
        )}
      </Container>
    </Box>
  );
}
