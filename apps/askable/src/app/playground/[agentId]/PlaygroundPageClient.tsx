'use client';

import * as React from 'react';
import {
  AppBar,
  Box,
  Button,
  Chip,
  Divider,
  FormControl,
  FormControlLabel,
  FormLabel,
  InputLabel,
  MenuItem,
  Paper,
  Radio,
  RadioGroup,
  Select,
  type SelectChangeEvent,
  Slider,
  Stack,
  Switch,
  TextField,
  Toolbar,
  Typography,
} from '@mui/material';
import MicIcon from '@mui/icons-material/Mic';
import MicOffIcon from '@mui/icons-material/MicOff';
import { VoiceOrb } from '@repo/ui/components/VoiceOrb';
import { AskableWSWidgetComponent, type WidgetState } from '@/widget/askable-ws';
import { AskableWSMultiWidget } from '@/widget/askable-ws-multi';
import { askableWsMultiWidgetCms } from '@/cms/askable-ws-multi-widget';
import { CONFIG_SUPPORTED_LANGUAGES } from '@/lib/config/ai';

const AGENT_KINDS = [
  'Customer support',
  'Leads qualification',
  'Sales',
  'Onboarding',
  'QnA',
  'FAQ',
  'Technical support',
  'Billing support',
  'Product discovery',
  'General assistant',
] as const;

const AGENT_VOICE_OPTIONS = [
  { id: 'Aoede', label: 'Female Breezy' },
  { id: 'Orus', label: 'Male Firm' },
  { id: 'Puck', label: 'Neutral Even' },
  { id: 'Leda', label: 'Multilingual Best' },
  { id: 'Charon', label: 'Male Deep' },
  { id: 'Kore', label: 'Female Warm' },
  { id: 'Fenrir', label: 'Neutral Bold' },
] as const;

const LANGUAGE_LABELS: Record<string, string> = {
  en: 'English',
  'en-IN': 'English (India)',
  'en-US': 'English (United States)',
  'en-GB': 'English (United Kingdom)',
  hi: 'Hindi',
  ta: 'Tamil',
  mr: 'Marathi',
  kn: 'Kannada',
  te: 'Telugu',
  ml: 'Malayalam',
  bn: 'Bengali',
  de: 'German',
  th: 'Thai',
};

const LANGUAGE_OPTIONS = CONFIG_SUPPORTED_LANGUAGES.map((code) => ({
  code,
  label: LANGUAGE_LABELS[code] ?? code,
}));

/** Built askable-ws bundles under `public/versions/*` (see `public/versions/`). */
const WIDGET_VERSION_OPTIONS = [
  { path: '/versions/dev', label: 'dev' },
  { path: '/versions/latest', label: 'latest' },
  { path: '/versions/dev-alpha', label: 'dev-alpha' },
  { path: '/versions/v0.2.0', label: 'v0.2.0' },
  { path: '/versions/v0.1.7', label: 'v0.1.7' },
  { path: '/versions/v0.1.6', label: 'v0.1.6' },
  { path: '/versions/v0.1.4', label: 'v0.1.4' },
  { path: '/versions/v0.1.3', label: 'v0.1.3' },
  { path: '/versions/v0.1.2', label: 'v0.1.2' },
  { path: '/versions/v0.1.1', label: 'v0.1.1' },
  { path: '/versions/v0.1.0', label: 'v0.1.0' },
  { path: '/versions/askable-ws-script-processor', label: 'script-processor' },
] as const;

async function generatePlaygroundFingerprint(): Promise<string> {
  const components: string[] = [];
  components.push(navigator.userAgent);
  try {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.textBaseline = 'top';
      ctx.font = '14px Arial';
      ctx.fillText('Askable Playground Fingerprint', 2, 2);
      const dataUrl = canvas.toDataURL();
      components.push(dataUrl.substring(0, 100));
    }
  } catch {
    // ignore
  }
  components.push(`${screen.width}x${screen.height}`);
  components.push(`${screen.colorDepth}`);
  components.push(Intl.DateTimeFormat().resolvedOptions().timeZone);
  const combined = components.join('|');
  let hash = 0;
  for (let i = 0; i < combined.length; i++) {
    const char = combined.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash;
  }
  return Math.abs(hash).toString(36);
}

type PlaygroundPageClientProps = {
  routeAgentId: string;
  /** When true, hides the standalone AppBar for use inside the dashboard shell. */
  embedded?: boolean;
};

export function PlaygroundPageClient({ routeAgentId, embedded = false }: PlaygroundPageClientProps) {
  const [connectionAgentId, setConnectionAgentId] = React.useState(routeAgentId);
  const [agentKind, setAgentKind] = React.useState<string>(AGENT_KINDS[0]);
  const [agentVersionLabel, setAgentVersionLabel] = React.useState('website / askable-ws');
  const [agentIdLabel, setAgentIdLabel] = React.useState(routeAgentId);

  const [language, setLanguage] = React.useState('en');
  const [voiceName, setVoiceName] = React.useState<string>(AGENT_VOICE_OPTIONS[0].id);
  const [voiceGender, setVoiceGender] = React.useState('female');
  const [voiceStyle, setVoiceStyle] = React.useState('warm, professional');
  const [multilingual, setMultilingual] = React.useState(false);
  const [thinkingDepth, setThinkingDepth] = React.useState<'brief' | 'balanced' | 'thorough'>('balanced');

  const [vadMode, setVadMode] = React.useState<'client_vad' | 'server_auto'>('server_auto');
  const [userSpeechSensitivity, setUserSpeechSensitivity] = React.useState<'high' | 'medium' | 'low'>('high');
  const [allowInterruptions, setAllowInterruptions] = React.useState(true);
  const [interruptionSensitivity, setInterruptionSensitivity] = React.useState(50);
  const [continueAfterFalseInterruption, setContinueAfterFalseInterruption] = React.useState(false);
  const [pauseCommitMs, setPauseCommitMs] = React.useState(800);
  const [enableNr, setEnableNr] = React.useState(true);

  const [summaryEmail, setSummaryEmail] = React.useState('');
  const [widgetVersionPath, setWidgetVersionPath] = React.useState<string>(WIDGET_VERSION_OPTIONS[0].path);
  /** Default voice-legacy: outer "Start voice" CTA wires micApiRef for askable-ws. */
  const [previewSurface, setPreviewSurface] = React.useState<'voice-legacy' | 'ws-multi'>('voice-legacy');
  const [wsMultiThemeId, setWsMultiThemeId] = React.useState<string>(askableWsMultiWidgetCms.defaultThemeId);
  const [wsMultiCustomCss, setWsMultiCustomCss] = React.useState('');
  const [wsMultiRequestedMode, setWsMultiRequestedMode] = React.useState<'text' | 'voice' | null>(null);

  const [wsUrl, setWsUrl] = React.useState('');
  const [sessionId, setSessionId] = React.useState('');
  const [sessionError, setSessionError] = React.useState<string | null>(null);
  const [applying, setApplying] = React.useState(false);

  const [widgetState, setWidgetState] = React.useState<WidgetState | null>(null);
  const micApiRef = React.useRef<{ handleMicClick: () => void; disconnect: () => void } | null>(null);
  const fingerprintRef = React.useRef<string | null>(null);
  /** After first-time session creation, start mic once the headless widget exposes its API. */
  const pendingMicAfterSessionRef = React.useRef(false);

  React.useEffect(() => {
    let cancelled = false;
    generatePlaygroundFingerprint().then((fp) => {
      if (!cancelled) fingerprintRef.current = fp;
    });
    return () => {
      cancelled = true;
    };
  }, []);

  React.useEffect(() => {
    setConnectionAgentId(routeAgentId);
    setAgentIdLabel(routeAgentId);
  }, [routeAgentId]);

  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      (window as unknown as { __ASKABLE_WS_VERSION_BASE__?: string }).__ASKABLE_WS_VERSION_BASE__ =
        widgetVersionPath;
    }
  }, [widgetVersionPath]);

  const applyConfiguration = React.useCallback(async (): Promise<boolean> => {
    setApplying(true);
    setSessionError(null);
    try {
      let fp = fingerprintRef.current;
      if (!fp) {
        fp = await generatePlaygroundFingerprint();
        fingerprintRef.current = fp;
      }
      const res = await fetch('/api/playground/ws-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          siteId: connectionAgentId.trim() || routeAgentId,
          fingerprint: fp,
          language,
          playground: {
            language,
            voiceName,
            widgetVersionBase: widgetVersionPath,
            agentKind,
            agentVersionLabel: agentVersionLabel.trim(),
            agentIdLabel: agentIdLabel.trim(),
            voiceGender,
            voiceStyle,
            multilingual,
            thinkingDepth,
            vadMode,
            enableNr,
            userSpeechSensitivity,
            allowInterruptions,
            interruptionSensitivity,
            continueAfterFalseInterruption,
            pauseCommitMs,
            summaryEmail: summaryEmail.trim() || undefined,
            ...(previewSurface === 'ws-multi'
              ? {
                  widgetType: 'askable-ws-multi',
                  mode: 'live-api-text',
                  layout: 'panel',
                }
              : {}),
          },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      if (!data.wsUrl || !data.sessionId) {
        throw new Error('Invalid session response');
      }
      setWsUrl(data.wsUrl);
      setSessionId(data.sessionId);
      if (typeof data.widgetVersionBase === 'string' && data.widgetVersionBase.startsWith('/versions/')) {
        setWidgetVersionPath(data.widgetVersionBase.replace(/\/$/, ''));
      }
      return true;
    } catch (e) {
      setSessionError(e instanceof Error ? e.message : 'Failed to start session');
      setWsUrl('');
      setSessionId('');
      return false;
    } finally {
      setApplying(false);
    }
  }, [
    routeAgentId,
    connectionAgentId,
    language,
    voiceName,
    widgetVersionPath,
    agentKind,
    agentVersionLabel,
    agentIdLabel,
    voiceGender,
    voiceStyle,
    multilingual,
    thinkingDepth,
    vadMode,
    enableNr,
    userSpeechSensitivity,
    allowInterruptions,
    interruptionSensitivity,
    continueAfterFalseInterruption,
    pauseCommitMs,
    summaryEmail,
    previewSurface,
  ]);

  const handleVoiceButtonClick = React.useCallback(async () => {
    if (applying) return;
    if (widgetState?.isRecording) {
      micApiRef.current?.handleMicClick();
      return;
    }

    // ws-multi owns its own session mint; outer applyConfiguration does not drive its mic.
    if (previewSurface === 'ws-multi') {
      pendingMicAfterSessionRef.current = true;
      setWsMultiRequestedMode('voice');
      if (micApiRef.current) {
        pendingMicAfterSessionRef.current = false;
        micApiRef.current.handleMicClick();
      }
      return;
    }

    if (!wsUrl) {
      const ok = await applyConfiguration();
      if (ok) {
        pendingMicAfterSessionRef.current = true;
      }
      return;
    }
    micApiRef.current?.handleMicClick();
  }, [applying, wsUrl, widgetState?.isRecording, applyConfiguration, previewSurface]);

  const handleDisconnect = React.useCallback(() => {
    pendingMicAfterSessionRef.current = false;
    setWsMultiRequestedMode(null);
    micApiRef.current?.disconnect();
    setWsUrl('');
    setSessionId('');
    setWidgetState(null);
  }, []);

  const orbActive =
    Boolean(widgetState?.isSpeaking) ||
    widgetState?.displayState === 'Agent speaking...' ||
    widgetState?.displayState === 'Speaking';

  type UiState = 'disconnected' | 'connecting' | 'listening' | 'thinking' | 'speaking' | 'ready';
  const uiState: UiState = (() => {
    if (applying) return 'connecting';
    if (!wsUrl) return 'disconnected';
    const displayState = widgetState?.displayState;
    if (displayState === 'Connecting...') return 'connecting';
    if (orbActive) return 'speaking';
    if (displayState === 'Thinking...') return 'thinking';
    if (widgetState?.isRecording || displayState === 'Listening') return 'listening';
    return 'ready';
  })();

  const stateLabelMap: Record<UiState, string> = {
    disconnected: 'Disconnected',
    connecting: 'Connecting',
    listening: 'Listening',
    thinking: 'Thinking',
    speaking: 'Agent speaking',
    ready: 'Connected',
  };

  const stateColorMap: Record<UiState, 'default' | 'primary' | 'success' | 'warning' | 'info' | 'secondary'> = {
    disconnected: 'default',
    connecting: 'info',
    listening: 'success',
    thinking: 'warning',
    speaking: 'secondary',
    ready: 'primary',
  };

  const statusLineMap: Record<UiState, string> = {
    disconnected: 'Tap Start voice to initiate a new session.',
    connecting: 'Connecting to your agent…',
    listening: 'Listening… you can speak now.',
    thinking: 'Thinking… the agent is preparing a response.',
    speaking: 'Agent is speaking.',
    ready: 'Connected. Tap Start voice to begin talking.',
  };

  const statusLine = statusLineMap[uiState];

  const primaryVoiceLabel =
    applying && !wsUrl
      ? 'Starting session…'
      : applying
        ? 'Applying…'
        : widgetState?.isRecording
          ? 'Stop listening'
          : wsUrl
            ? 'Start voice'
            : 'Start session';

  return (
    <Box
      sx={{
        minHeight: embedded ? 'auto' : '100vh',
        bgcolor: embedded
          ? 'transparent'
          : (theme) => (theme.palette.mode === 'light' ? theme.palette.grey[200] : theme.palette.grey[900]),
      }}
    >
      {!embedded && (
      <AppBar position="sticky" color="inherit" elevation={0} sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Toolbar sx={{ gap: 2 }}>
          <Typography variant="h6" sx={{ flexGrow: 1 }}>
            Askable Voice Assistant
          </Typography>
          <Chip label={stateLabelMap[uiState]} color={stateColorMap[uiState]} variant={uiState === 'disconnected' ? 'outlined' : 'filled'} />
        </Toolbar>
      </AppBar>
      )}

      <Stack
        direction={{ xs: 'column', lg: 'row' }}
        spacing={3}
        alignItems="stretch"
        sx={{
          py: embedded ? 0 : 2,
          px: embedded ? 0 : { xs: 2, md: 3 },
          maxHeight: embedded ? 'none' : { xs: 'none', lg: 'calc(100vh - 64px)' },
          overflow: { xs: 'visible', lg: embedded ? 'visible' : 'hidden' },
        }}
      >
        <Box sx={{ flex: 1, minWidth: 0, overflow: { xs: 'visible', lg: 'auto' }, pr: { lg: 0.5 } }}>
          <Paper
            elevation={0}
            sx={{
              p: { xs: 2.5, md: 3.5 },
              minHeight: 300,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              bgcolor: 'background.paper',
              border: 2,
              borderColor: 'divider',
            }}
          >
            <Typography variant="overline" color="text.secondary" sx={{ mb: 2 }}>
              Askable WS · website agent playground
            </Typography>
            <Box sx={{ mb: 2, p: 2, borderRadius: '50%', backgroundColor: 'action.hover' }}>
              <VoiceOrb isActive={orbActive} size={120} />
            </Box>
            <Typography variant="h6" align="center" gutterBottom>
              {agentKind}
            </Typography>
            <Typography variant="body2" color="text.secondary" align="center" sx={{ mb: 3, maxWidth: 360 }}>
              {statusLine}
            </Typography>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
              <Button
                variant="contained"
                color={stateColorMap[uiState] === 'default' ? 'primary' : stateColorMap[uiState]}
                size="large"
                disabled={applying}
                onClick={() => void handleVoiceButtonClick()}
                startIcon={widgetState?.isRecording ? <MicOffIcon /> : <MicIcon />}
                sx={{ borderRadius: 999, px: 4, py: 1.5, minWidth: 180 }}
              >
                {primaryVoiceLabel}
              </Button>
              <Button
                variant="outlined"
                color="error"
                size="large"
                disabled={!wsUrl || applying}
                onClick={handleDisconnect}
                sx={{ borderRadius: 999, px: 3, py: 1.5, minWidth: 140 }}
              >
                Disconnect
              </Button>
            </Stack>
            {sessionError && (
              <Typography color="error" variant="body2" sx={{ mt: 2 }} align="center">
                {sessionError}
              </Typography>
            )}
            <Typography variant="caption" color="text.secondary" sx={{ mt: 3 }} align="center">
              Session: {sessionId ? `${sessionId.slice(0, 24)}…` : '—'} · Agent config lookup:{' '}
              <strong>{connectionAgentId || routeAgentId}</strong>
            </Typography>
          </Paper>

          <Paper variant="outlined" sx={{ mt: 2, p: 2, bgcolor: 'background.paper', borderWidth: 2 }}>
            <Typography variant="subtitle1" fontWeight={600} gutterBottom>
              Agent &amp; widget
            </Typography>
            <Box
              sx={{
                display: 'grid',
                gap: 2,
                gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' },
              }}
            >
              <FormControl fullWidth size="small">
                <InputLabel id="agent-kind">Agent type</InputLabel>
                <Select
                  labelId="agent-kind"
                  label="Agent type"
                  value={agentKind}
                  onChange={(e: SelectChangeEvent) => setAgentKind(e.target.value)}
                >
                  {AGENT_KINDS.map((k) => (
                    <MenuItem key={k} value={k}>
                      {k}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <FormControl fullWidth size="small">
                <InputLabel id="widget-version">askable-ws bundle</InputLabel>
                <Select
                  labelId="widget-version"
                  label="askable-ws bundle"
                  value={widgetVersionPath}
                  onChange={(e: SelectChangeEvent) => setWidgetVersionPath(e.target.value)}
                >
                  {WIDGET_VERSION_OPTIONS.map((v) => (
                    <MenuItem key={v.path} value={v.path}>
                      {v.label} ({v.path})
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <TextField
                fullWidth
                size="small"
                label="Agent id (config lookup)"
                value={connectionAgentId}
                onChange={(e) => setConnectionAgentId(e.target.value)}
                helperText="Must match an Askable agent with your origin allowed"
              />

              <TextField
                fullWidth
                size="small"
                label="Session label"
                value={agentIdLabel}
                onChange={(e) => setAgentIdLabel(e.target.value)}
              />

              <TextField
                fullWidth
                size="small"
                label="Version label"
                value={agentVersionLabel}
                onChange={(e) => setAgentVersionLabel(e.target.value)}
                sx={{ gridColumn: { xs: 'auto', md: '1 / -1' } }}
              />
            </Box>

            <Divider sx={{ my: 2 }} />
            <Typography variant="subtitle2" gutterBottom>
              Scope note
            </Typography>
            <Typography variant="body2" color="text.secondary">
              This playground targets <strong>website</strong> voice agents only.
            </Typography>
          </Paper>
        </Box>

        <Paper
          elevation={0}
          sx={{
            width: { xs: '100%', lg: 400 },
            flexShrink: 0,
            p: 2.5,
            bgcolor: 'background.paper',
            border: 2,
            borderColor: 'divider',
            maxHeight: { lg: '100%' },
            overflow: 'auto',
          }}
        >
          <Typography variant="subtitle1" fontWeight={600} gutterBottom>
            Voice activity &amp; detection
          </Typography>

          <FormControl component="fieldset" variant="standard" sx={{ mb: 2, width: '100%' }}>
            <FormLabel component="legend" sx={{ fontSize: '0.875rem', fontWeight: 600, mb: 0.5 }}>
              Detection mode
            </FormLabel>
            <RadioGroup
              value={vadMode}
              onChange={(_, v) => setVadMode(v as 'client_vad' | 'server_auto')}
            >
              <FormControlLabel
                value="server_auto"
                control={<Radio size="small" />}
                label="Server Speech Detection"
              />
              <FormControlLabel
                value="client_vad"
                control={<Radio size="small" />}
                label="Client VAD"
              />
            </RadioGroup>
            <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
              Client VAD uses activity detection in the widget path. Server mode runs speech detection on the
              proxy.
            </Typography>
          </FormControl>

          <Divider sx={{ my: 2 }} />

          <Typography variant="subtitle2" fontWeight={600} gutterBottom>
            Noise reduction
          </Typography>
          <FormControlLabel
            control={
              <Switch
                checked={enableNr}
                onChange={(_, v) => setEnableNr(v)}
                color="primary"
              />
            }
            label="Enable server noise reduction (NR)"
            sx={{ mb: 1, display: 'block', alignItems: 'flex-start' }}
          />
          <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>
            Improves speech activity detection in noisy environments.
          </Typography>

          <Divider sx={{ my: 2 }} />

          <Typography variant="subtitle2" fontWeight={600} gutterBottom>
            Speech sensitivity
          </Typography>
          <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>
            Sensitivity to detecting your speech. A higher setting may also pick up background voices or noise.
          </Typography>
          <FormControl fullWidth size="small" sx={{ mb: 2 }}>
            <InputLabel id="user-speech-sens">Level</InputLabel>
            <Select
              labelId="user-speech-sens"
              label="Level"
              value={userSpeechSensitivity}
              onChange={(e: SelectChangeEvent) =>
                setUserSpeechSensitivity(e.target.value as 'high' | 'medium' | 'low')
              }
            >
              <MenuItem value="high">High</MenuItem>
              <MenuItem value="medium">Medium</MenuItem>
              <MenuItem value="low">Low</MenuItem>
            </Select>
          </FormControl>

          <Divider sx={{ my: 2 }} />

          <Typography variant="subtitle2" fontWeight={600} gutterBottom>
            Interruption
          </Typography>
          <FormControlLabel
            control={
              <Switch
                checked={allowInterruptions}
                onChange={(_, v) => setAllowInterruptions(v)}
                color="primary"
              />
            }
            label="Allow interruptions"
            sx={{ mb: 1, display: 'block', alignItems: 'flex-start' }}
          />
          <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>
            Sensitivity to interruptions while the agent is speaking (barge-in).
          </Typography>
          <Slider
            size="small"
            value={interruptionSensitivity}
            onChange={(_, v) => setInterruptionSensitivity(v as number)}
            min={0}
            max={100}
            step={1}
            disabled={!allowInterruptions}
            valueLabelDisplay="auto"
            sx={{ mb: 0.5 }}
          />
          <FormControlLabel
            control={
              <Switch
                checked={continueAfterFalseInterruption}
                onChange={(_, v) => setContinueAfterFalseInterruption(v)}
                color="primary"
              />
            }
            label="Continue after false-positive interruptions"
            sx={{ mb: 1, mt: 1, display: 'block', alignItems: 'flex-start' }}
          />
          <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>
            When on, the agent tries to resume if a noise was mistaken for you interrupting.
          </Typography>

          <Divider sx={{ my: 2 }} />

          <Typography variant="subtitle2" fontWeight={600} gutterBottom>
            Speech settings
          </Typography>
          <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>
            Pause sensitivity — allow gaps between sentences. How long the agent waits before committing your
            input (end of turn).
          </Typography>
          <Slider
            size="small"
            value={pauseCommitMs}
            onChange={(_, v) => setPauseCommitMs(v as number)}
            min={200}
            max={3000}
            step={50}
            valueLabelDisplay="auto"
            valueLabelFormat={(v) => `${v} ms`}
            sx={{ mb: 2 }}
          />

          <Divider sx={{ my: 2 }} />

          <Typography variant="subtitle1" fontWeight={600} gutterBottom>
            Language &amp; voice persona
          </Typography>

          <FormControl fullWidth size="small" sx={{ mb: 2 }}>
            <InputLabel id="playground-language">Language</InputLabel>
            <Select
              labelId="playground-language"
              label="Language"
              value={language}
              onChange={(e: SelectChangeEvent) => setLanguage(e.target.value)}
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <MenuItem key={opt.code} value={opt.code}>
                  {opt.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl fullWidth size="small" sx={{ mb: 2 }}>
            <InputLabel id="voice-name">Agent Voice</InputLabel>
            <Select
              labelId="voice-name"
              label="Agent Voice"
              value={voiceName}
              onChange={(e: SelectChangeEvent) => setVoiceName(e.target.value)}
            >
              {AGENT_VOICE_OPTIONS.map((v) => (
                <MenuItem key={v.id} value={v.id}>
                  {v.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl fullWidth size="small" sx={{ mb: 2 }}>
            <InputLabel id="vg">Voice gender</InputLabel>
            <Select
              labelId="vg"
              label="Voice gender"
              value={voiceGender}
              onChange={(e: SelectChangeEvent) => setVoiceGender(e.target.value)}
            >
              <MenuItem value="female">Female</MenuItem>
              <MenuItem value="male">Male</MenuItem>
              <MenuItem value="neutral">Neutral</MenuItem>
            </Select>
          </FormControl>

          <TextField
            fullWidth
            size="small"
            label="Voice style"
            value={voiceStyle}
            onChange={(e) => setVoiceStyle(e.target.value)}
            sx={{ mb: 2 }}
          />

          <FormControlLabel
            control={
              <Switch checked={multilingual} onChange={(_, v) => setMultilingual(v)} color="primary" />
            }
            label="Multilingual behavior"
            sx={{ mb: 2, display: 'block' }}
          />

          <FormControl fullWidth size="small" sx={{ mb: 2 }}>
            <InputLabel id="think">Thinking depth</InputLabel>
            <Select
              labelId="think"
              label="Thinking depth"
              value={thinkingDepth}
              onChange={(e: SelectChangeEvent) =>
                setThinkingDepth(e.target.value as 'brief' | 'balanced' | 'thorough')
              }
            >
              <MenuItem value="brief">Brief</MenuItem>
              <MenuItem value="balanced">Balanced</MenuItem>
              <MenuItem value="thorough">Thorough</MenuItem>
            </Select>
          </FormControl>

          <Divider sx={{ my: 2 }} />

          <Typography variant="subtitle1" fontWeight={600} gutterBottom>
            Preview surface
          </Typography>
          <FormControl fullWidth size="small" sx={{ mb: 2 }}>
            <InputLabel id="preview-surface">Preview</InputLabel>
            <Select
              labelId="preview-surface"
              label="Preview"
              value={previewSurface}
              onChange={(e: SelectChangeEvent) => {
                const next = e.target.value as 'voice-legacy' | 'ws-multi';
                setPreviewSurface(next);
                setWsMultiRequestedMode(null);
                pendingMicAfterSessionRef.current = false;
                micApiRef.current = null;
                setWidgetState(null);
                if (next === 'ws-multi') {
                  setWsUrl('');
                  setSessionId('');
                }
              }}
            >
              <MenuItem value="ws-multi">askable-ws-multi (text panel)</MenuItem>
              <MenuItem value="voice-legacy">askable-ws (voice orb)</MenuItem>
            </Select>
          </FormControl>

          <Divider sx={{ my: 2 }} />

          <Typography variant="subtitle1" fontWeight={600} gutterBottom>
            Widget theme
          </Typography>
          <FormControl fullWidth size="small" sx={{ mb: 2 }} disabled={previewSurface !== 'ws-multi'}>
            <InputLabel id="ws-multi-theme">Theme</InputLabel>
            <Select
              labelId="ws-multi-theme"
              label="Theme"
              value={wsMultiThemeId}
              onChange={(e: SelectChangeEvent) => setWsMultiThemeId(e.target.value)}
            >
              {askableWsMultiWidgetCms.themes.map((theme) => (
                <MenuItem key={theme.id} value={theme.id}>
                  {theme.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <TextField
            fullWidth
            size="small"
            multiline
            minRows={3}
            label="Custom CSS"
            value={wsMultiCustomCss}
            onChange={(e) => setWsMultiCustomCss(e.target.value)}
            disabled={previewSurface !== 'ws-multi' || wsMultiThemeId !== 'custom'}
            helperText="Used when theme is Custom CSS — same pattern as dashboard General settings."
            sx={{ mb: 2 }}
          />

          <Typography variant="subtitle1" fontWeight={600} gutterBottom>
            Conversation summary
          </Typography>
          <TextField
            fullWidth
            size="small"
            type="email"
            label="Email for summary"
            value={summaryEmail}
            onChange={(e) => setSummaryEmail(e.target.value)}
            helperText="When valid, summaries are emailed here when the session is disconnected."
            sx={{ mb: 2 }}
          />

          <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1.5 }}>
            Voice creates a session automatically on first use. Use this button after you change settings to start a
            new session with the updated values.
          </Typography>
          <Button fullWidth variant="outlined" onClick={() => void applyConfiguration()} disabled={applying}>
            {applying ? 'Applying…' : 'Apply configuration (new session)'}
          </Button>
        </Paper>
      </Stack>

      {previewSurface === 'ws-multi' ? (
        <AskableWSMultiWidget
          key={`${wsMultiThemeId}:${wsMultiCustomCss.length}`}
          siteId={connectionAgentId.trim() || routeAgentId}
          language={language}
          layout="panel"
          defaultInteractionMode="text"
          operatorEmbed
          requestInteractionMode={wsMultiRequestedMode}
          enableAttachments
          enableWorkflowStatus
          enableLiveVideo
          themeId={wsMultiThemeId}
          customCss={wsMultiThemeId === 'custom' ? wsMultiCustomCss : undefined}
          playgroundExtras={{
            language,
            voiceName,
            widgetVersionBase: widgetVersionPath,
            agentKind,
            agentVersionLabel: agentVersionLabel.trim(),
            agentIdLabel: agentIdLabel.trim(),
            voiceGender,
            voiceStyle,
            multilingual,
            thinkingDepth,
            vadMode,
            enableNr,
            userSpeechSensitivity,
            allowInterruptions,
            interruptionSensitivity,
            continueAfterFalseInterruption,
            pauseCommitMs,
            summaryEmail: summaryEmail.trim() || undefined,
          }}
          onMicApiReady={(api) => {
            micApiRef.current = api;
            if (pendingMicAfterSessionRef.current) {
              pendingMicAfterSessionRef.current = false;
              queueMicrotask(() => {
                void api.handleMicClick();
              });
            }
          }}
          onVoiceStateChange={(state) => {
            if (!state) {
              setWidgetState(null);
              return;
            }
            setWidgetState({
              isRecording: state.isRecording,
              isSpeaking: state.isSpeaking,
              isConnected: state.isConnected,
              displayState: state.displayState as WidgetState['displayState'],
              language,
            });
          }}
          onSessionChange={(session) => {
            setWsUrl(session.wsUrl);
            setSessionId(session.sessionId);
          }}
        />
      ) : null}

      {previewSurface === 'voice-legacy' && wsUrl && sessionId ? (
        <AskableWSWidgetComponent
          key={sessionId}
          language={language}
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
