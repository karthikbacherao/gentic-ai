'use client';

import * as React from 'react';
import { alpha } from '@mui/material/styles';
import { Box, Button, Chip, Stack, Typography } from '@mui/material';
import MicRoundedIcon from '@mui/icons-material/MicRounded';
import GraphicEqRoundedIcon from '@mui/icons-material/GraphicEqRounded';
import { motion } from 'framer-motion';
import { AskableWSWidgetComponent, type WidgetState } from '@/widget/askable-ws';

type DemoUiState = 'idle' | 'connecting' | 'listening' | 'thinking' | 'speaking' | 'ready' | 'error';
type DemoVariant = 'gradient' | 'mesh';
type AskableDemoProps = {
  forcedAgentId?: string;
  autoStart?: boolean;
};

const AGENT_ID_INDIA = 'askable-homepage';
const AGENT_ID_GLOBAL = 'askable-homepage';
const AB_STORAGE_KEY = 'askable-homepage-demo-variant';

function isForcedIndiaAgent(forcedAgentId?: string): boolean {
  if (!forcedAgentId) return false;
  const normalized = forcedAgentId.trim().toLowerCase();
  return normalized.endsWith('-hi') || normalized.includes('india');
}

function hashString(input: string): string {
  let h = 0;
  for (let i = 0; i < input.length; i += 1) {
    h = (h << 5) - h + input.charCodeAt(i);
    h |= 0;
  }
  return Math.abs(h).toString(36);
}

async function buildFingerprint(): Promise<string> {
  if (typeof window === 'undefined') return 'ssr';
  const parts = [
    navigator.userAgent,
    navigator.language,
    Intl.DateTimeFormat().resolvedOptions().timeZone,
    `${window.screen.width}x${window.screen.height}`,
    `${window.screen.colorDepth}`,
  ];
  return hashString(parts.join('|'));
}

async function isLikelyIndiaUser(): Promise<boolean> {
  if (typeof window === 'undefined') return false;

  // Prefer a geo check when available; keep timeout small.
  try {
    const ctrl = new AbortController();
    const id = window.setTimeout(() => ctrl.abort(), 1400);
    const res = await fetch('https://ipapi.co/json/', { signal: ctrl.signal });
    window.clearTimeout(id);
    if (res.ok) {
      const data = (await res.json()) as { country_code?: string };
      if (data.country_code?.toUpperCase() === 'IN') return true;
      return false;
    }
  } catch {
    // fallback below
  }

  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  if (tz.includes('Asia/Kolkata') || tz.includes('Asia/Calcutta')) return true;

  const lang = navigator.language.toLowerCase();
  return (
    lang.startsWith('hi') ||
    lang.startsWith('ta') ||
    lang.startsWith('te') ||
    lang.startsWith('kn') ||
    lang.startsWith('ml') ||
    lang.startsWith('mr') ||
    lang.startsWith('bn')
  );
}

function pickVariant(): DemoVariant {
  if (typeof window === 'undefined') return 'gradient';
  const stored = localStorage.getItem(AB_STORAGE_KEY);
  if (stored === 'gradient' || stored === 'mesh') return stored;
  const basis = `${navigator.userAgent}|${navigator.language}|${window.screen.width}`;
  const v: DemoVariant = Math.abs(basis.split('').reduce((a, c) => a + c.charCodeAt(0), 0)) % 2 === 0 ? 'gradient' : 'mesh';
  localStorage.setItem(AB_STORAGE_KEY, v);
  return v;
}

function emitMetric(name: string, payload: Record<string, unknown>) {
  if (typeof window === 'undefined') return;
  const body = { name, ts: Date.now(), ...payload };
  window.dispatchEvent(new CustomEvent('askable:homepage-demo-metric', { detail: body }));
  (window as unknown as { dataLayer?: unknown[] }).dataLayer?.push({ event: 'askable_homepage_demo', ...body });
}

export default function AskableDemo({ forcedAgentId, autoStart = false }: AskableDemoProps) {
  const [agentId, setAgentId] = React.useState(forcedAgentId || AGENT_ID_GLOBAL);
  const [isIndiaExperience, setIsIndiaExperience] = React.useState(isForcedIndiaAgent(forcedAgentId));
  const [variant, setVariant] = React.useState<DemoVariant>('gradient');

  const [sessionError, setSessionError] = React.useState<string | null>(null);
  const [wsUrl, setWsUrl] = React.useState('');
  const [sessionId, setSessionId] = React.useState('');
  const [applying, setApplying] = React.useState(false);
  const [widgetState, setWidgetState] = React.useState<WidgetState | null>(null);

  const [liveAgents, setLiveAgents] = React.useState<number>(116);
  const [latencyMs, setLatencyMs] = React.useState<number>(162);
  const [overlapAttempts, setOverlapAttempts] = React.useState(0);

  const sessionStartRef = React.useRef<number | null>(null);
  const firstSpeakRef = React.useRef(false);
  const micApiRef = React.useRef<{ handleMicClick: () => void; disconnect: () => void } | null>(null);
  const pendingMicAfterSessionRef = React.useRef(false);
  const mountedRef = React.useRef(false);
  const autoStartedRef = React.useRef(false);

  React.useEffect(() => {
    mountedRef.current = true;
    setVariant(pickVariant());
    if (forcedAgentId) {
      const forcedIndia = isForcedIndiaAgent(forcedAgentId);
      setIsIndiaExperience(forcedIndia);
      emitMetric('demo_view', { variant: pickVariant(), agentId: forcedAgentId, forced: true });
      return () => {
        mountedRef.current = false;
      };
    }
    void (async () => {
      const inIndia = await isLikelyIndiaUser();
      if (!mountedRef.current) return;
      const resolved = inIndia ? AGENT_ID_INDIA : AGENT_ID_GLOBAL;
      setAgentId(resolved);
      setIsIndiaExperience(inIndia);
      emitMetric('demo_view', { variant: pickVariant(), agentId: resolved, inIndia });
    })();
    return () => {
      mountedRef.current = false;
    };
  }, [forcedAgentId]);

  React.useEffect(() => {
    const id = window.setInterval(() => {
      setLiveAgents((n) => Math.max(85, Math.min(190, n + (Math.random() > 0.5 ? 1 : -1))));
      setLatencyMs((n) => Math.max(95, Math.min(380, n + Math.round((Math.random() - 0.5) * 26))));
    }, 2600);
    return () => window.clearInterval(id);
  }, []);

  const uiState: DemoUiState = React.useMemo(() => {
    if (sessionError) return 'error';
    if (applying) return 'connecting';
    if (!wsUrl) return 'idle';
    const d = widgetState?.displayState;
    if (d === 'Connecting...') return 'connecting';
    if (widgetState?.isSpeaking || d === 'Agent speaking...' || d === 'Speaking') return 'speaking';
    if (d === 'Thinking...') return 'thinking';
    if (widgetState?.isRecording || d === 'Listening') return 'listening';
    return 'ready';
  }, [applying, wsUrl, widgetState, sessionError]);

  React.useEffect(() => {
    if (uiState === 'speaking' && sessionStartRef.current && !firstSpeakRef.current) {
      firstSpeakRef.current = true;
      const firstResponseMs = Date.now() - sessionStartRef.current;
      setLatencyMs(Math.max(90, Math.min(650, Math.round(firstResponseMs))));
      emitMetric('first_response', { firstResponseMs, agentId, variant });
    }
  }, [uiState, agentId, variant]);

  const auraColor = (() => {
    if (uiState === 'listening') return '#22c55e';
    if (uiState === 'thinking') return '#f59e0b';
    if (uiState === 'speaking') return '#8b5cf6';
    if (uiState === 'connecting') return '#38bdf8';
    return '#c084fc';
  })();

  const stateHint =
    uiState === 'listening'
      ? 'Listening: Speak naturally now'
      : uiState === 'thinking'
        ? 'Thinking: Please wait for response'
        : uiState === 'speaking'
          ? 'Agent speaking: avoid interrupting'
          : uiState === 'connecting'
            ? 'Connecting to live agent...'
            : uiState === 'error'
              ? 'Connection issue. Tap to retry.'
              : 'Ready: tap mic to start';

  const applyConfiguration = React.useCallback(async (): Promise<boolean> => {
    setApplying(true);
    setSessionError(null);
    firstSpeakRef.current = false;
    sessionStartRef.current = Date.now();
    try {
      const fingerprint = await buildFingerprint();
      const language = isIndiaExperience || agentId.endsWith('-hi') ? 'hi' : 'en';
      const res = await fetch('/api/playground/ws-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          siteId: agentId,
          fingerprint,
          language,
          playground: {
            language,
            // Do not override voiceName — use the agent's configured voice
            // (e.g. Aoede). Hardcoding Orus/Kore made askable-sales sound male
            // despite voiceName=Aoede in agent config.
            // voiceName: isIndiaExperience ? 'Kore' : 'Orus',
            agentKind: 'Homepage demo',
            agentVersionLabel: 'homepage-v2-demo',
            agentIdLabel: agentId,
            thinkingDepth: 'balanced',
            vadMode: 'server_auto',
            enableNr: true,
            userSpeechSensitivity: 'high',
            allowInterruptions: true,
            interruptionSensitivity: 55,
            continueAfterFalseInterruption: true,
            pauseCommitMs: 700,
          },
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { wsUrl?: string; sessionId?: string; error?: string };
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      if (!data.wsUrl || !data.sessionId) throw new Error('Invalid session response');
      setWsUrl(data.wsUrl);
      setSessionId(data.sessionId);
      emitMetric('session_created', { agentId, variant });
      return true;
    } catch (e) {
      setSessionError(e instanceof Error ? e.message : 'Failed to start session');
      setWsUrl('');
      setSessionId('');
      emitMetric('session_error', { agentId, variant });
      return false;
    } finally {
      setApplying(false);
    }
  }, [agentId, isIndiaExperience, variant]);

  const handleMicPress = React.useCallback(async () => {
    emitMetric('click_to_talk', { agentId, variant, uiState });
    if (uiState === 'speaking') {
      setOverlapAttempts((n) => n + 1);
      emitMetric('overlap_attempt', { agentId, variant });
    }
    if (applying) return;
    if (widgetState?.isRecording) {
      micApiRef.current?.handleMicClick();
      return;
    }
    if (!wsUrl) {
      const ok = await applyConfiguration();
      if (ok) pendingMicAfterSessionRef.current = true;
      return;
    }
    micApiRef.current?.handleMicClick();
  }, [agentId, variant, uiState, applying, widgetState?.isRecording, wsUrl, applyConfiguration]);

  React.useEffect(() => {
    if (!autoStart || autoStartedRef.current || applying) return;
    autoStartedRef.current = true;
    void handleMicPress();
  }, [autoStart, applying, handleMicPress]);

  const bgStyle =
    variant === 'mesh'
      ? {
          background:
            'radial-gradient(circle at 20% 20%, rgba(255,255,255,0.38), transparent 45%), radial-gradient(circle at 80% 15%, rgba(196,181,253,0.38), transparent 42%), linear-gradient(145deg, #f5f3ff 0%, #ede9fe 45%, #f3e8ff 100%)',
          '&::before': {
            content: '""',
            position: 'absolute',
            inset: 0,
            backgroundImage:
              'linear-gradient(rgba(124,58,237,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(124,58,237,0.08) 1px, transparent 1px)',
            backgroundSize: '24px 24px',
            maskImage: 'radial-gradient(circle at center, black 55%, transparent 100%)',
            pointerEvents: 'none',
          },
        }
      : {
          background: 'linear-gradient(145deg, #f8f5ff 0%, #ede9fe 45%, #f5d0fe 100%)',
        };

  return (
    <Box
      sx={{
        position: 'relative',
        width: '100%',
        maxWidth: 590,
        mx: 'auto',
        borderRadius: 4,
        border: `1px solid ${alpha('#8b5cf6', 0.22)}`,
        overflow: 'hidden',
        p: { xs: 2.25, md: 2.8 },
        ...bgStyle,
        boxShadow: `0 24px 48px ${alpha('#6d28d9', 0.16)}`,
      }}
    >
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
        <Stack spacing={0.75} alignItems="flex-start">
          <Chip
            icon={<GraphicEqRoundedIcon sx={{ fontSize: 16 }} />}
            label={isIndiaExperience ? 'Agent: Askable Global (English)' : 'Agent: Askable Global (English)'}
            size="small"
            sx={{
              bgcolor: alpha('#ffffff', 0.72),
              border: `1px solid ${alpha('#8b5cf6', 0.25)}`,
              fontWeight: 600,
            }}
          />
          <Stack direction="row" spacing={0.75} sx={{ flexWrap: 'wrap' }}>
            <Chip size="small" label="Listening" sx={{ bgcolor: alpha('#22c55e', uiState === 'listening' ? 0.3 : 0.16) }} />
            <Chip size="small" label="Thinking" sx={{ bgcolor: alpha('#f59e0b', uiState === 'thinking' ? 0.3 : 0.16) }} />
            <Chip size="small" label="Speaking" sx={{ bgcolor: alpha('#8b5cf6', uiState === 'speaking' ? 0.3 : 0.16) }} />
          </Stack>
        </Stack>
        <Stack spacing={0.75} alignItems="flex-end">
          <Chip
            size="small"
            label={`${liveAgents} live agents`}
            sx={{ bgcolor: alpha('#ffffff', 0.82), border: `1px solid ${alpha('#0f172a', 0.14)}`, fontWeight: 600 }}
          />
          <Chip
            size="small"
            label={`${latencyMs}ms latency`}
            sx={{ bgcolor: alpha('#ffffff', 0.82), border: `1px solid ${alpha('#0f172a', 0.14)}`, fontWeight: 600 }}
          />
        </Stack>
      </Stack>

      <Box sx={{ mt: 2.25, mb: 1.4, display: 'flex', justifyContent: 'center' }}>
        <Box sx={{ position: 'relative', width: 210, height: 210, display: 'grid', placeItems: 'center' }}>
          {[0, 1, 2].map((i) => (
            <motion.div
              key={i}
              animate={{
                scale: uiState === 'speaking' ? [1, 1.22, 1] : uiState === 'thinking' ? [1, 1.12, 1] : [1, 1.08, 1],
                opacity: uiState === 'speaking' ? [0.35, 0.1, 0.35] : [0.24, 0.08, 0.24],
              }}
              transition={{ duration: 1.6 + i * 0.3, repeat: Infinity, ease: 'easeInOut', delay: i * 0.18 }}
              style={{
                position: 'absolute',
                width: `${118 + i * 30}px`,
                height: `${118 + i * 30}px`,
                borderRadius: '999px',
                border: `2px solid ${alpha(auraColor, 0.6 - i * 0.12)}`,
                boxShadow: `0 0 24px ${alpha(auraColor, 0.22)}`,
              }}
            />
          ))}
          <Box
            sx={{
              width: 88,
              height: 88,
              borderRadius: '999px',
              display: 'grid',
              placeItems: 'center',
              background: `radial-gradient(circle, ${alpha(auraColor, 0.32)} 0%, ${alpha(auraColor, 0.06)} 70%, transparent 100%)`,
            }}
          >
            <Typography sx={{ fontWeight: 700, color: '#4c1d95', fontSize: 12 }}>{uiState.toUpperCase()}</Typography>
          </Box>
        </Box>
      </Box>

      <Stack alignItems="center" spacing={0.7}>
        <Button
          variant="contained"
          onClick={() => void handleMicPress()}
          startIcon={<MicRoundedIcon />}
          sx={{
            minWidth: 188,
            borderRadius: 999,
            py: 1.2,
            px: 3,
            fontWeight: 700,
            textTransform: 'none',
            bgcolor: '#f97316',
            boxShadow: `0 10px 24px ${alpha('#f97316', 0.42)}`,
            '&:hover': { bgcolor: '#ea580c' },
          }}
        >
          {applying ? 'Starting...' : widgetState?.isRecording ? 'Stop' : 'Talk to Askable'}
        </Button>
        <Typography sx={{ fontSize: 13, color: alpha('#4c1d95', 0.84), fontWeight: 600 }}>Click to Talk</Typography>
        <Typography sx={{ fontSize: 12, color: alpha('#334155', 0.86), textAlign: 'center', maxWidth: 420 }}>
          {stateHint} - Askable's agent answers website and phone questions instantly.
          Try asking:
          <span style={{ fontWeight: 600 }}>• "What does Askable do?" • "Book a demo for me" • "How does billing work?"</span>
     
        </Typography>
        {overlapAttempts > 0 && (
          <Typography sx={{ fontSize: 11.5, color: alpha('#b45309', 0.95) }}>
            Overlap hints triggered: {overlapAttempts}
          </Typography>
        )}
        {sessionError && (
          <Typography sx={{ fontSize: 12, color: '#b91c1c' }}>
            {sessionError}
          </Typography>
        )}
      </Stack>

      {wsUrl && sessionId ? (
        <AskableWSWidgetComponent
          key={sessionId}
          language={isIndiaExperience || agentId.endsWith('-hi') ? 'hi' : 'en'}
          wsUrl={wsUrl}
          sessionId={sessionId}
          initialConnected={false}
          onMicApiReady={(api) => {
            micApiRef.current = api;
            if (pendingMicAfterSessionRef.current) {
              pendingMicAfterSessionRef.current = false;
              queueMicrotask(() => {
                void api.handleMicClick();
              });
            }
          }}
          onStateChange={setWidgetState}
        />
      ) : null}
    </Box>
  );
}

