'use client';

import * as React from 'react';
import {
  Alert,
  Box,
  Chip,
  CircularProgress,
  IconButton,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import { OutlinedField } from '@repo/ui/components/forms/OutlinedField';
import { genticFormIds, genticPlaygroundPage } from '@/cms/gentic-dashboard';
import { useAuth } from '@/contexts/AuthContext';

export type PlaygroundChatMessage = {
  id: string;
  role: 'user' | 'agent';
  text: string;
};

type PlaygroundLiveChatProps = {
  agentId: string;
  agentName: string;
};

export default function PlaygroundLiveChat({ agentId, agentName }: PlaygroundLiveChatProps) {
  const { getAuthHeaders } = useAuth();
  const [messages, setMessages] = React.useState<PlaygroundChatMessage[]>([]);
  const [input, setInput] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const endRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    setMessages([]);
    setInput('');
    setError(null);
  }, [agentId]);

  React.useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, busy]);

  const sendMessage = async () => {
    const text = input.trim();
    if (!text || busy) return;

    const userMsg: PlaygroundChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setBusy(true);
    setError(null);

    try {
      const res = await fetch('/api/gentic/admin/playground/chat', {
        method: 'POST',
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          agentId,
          message: text,
          history: messages.map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const json = (await res.json()) as { success?: boolean; text?: string; error?: string };
      if (!res.ok || !json.success || !json.text) {
        throw new Error(json.error ?? `Chat failed (${res.status})`);
      }
      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: 'agent', text: json.text! },
      ]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Chat failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Paper variant="outlined" sx={{ display: 'flex', flexDirection: 'column', minHeight: 420 }}>
      <Box sx={{ px: 2, py: 1.5, borderBottom: 1, borderColor: 'divider' }}>
        <Stack direction="row" spacing={1} alignItems="center">
          <Typography variant="subtitle1">Live chat</Typography>
          <Chip label={agentName} size="small" variant="outlined" />
        </Stack>
      </Box>

      <Box sx={{ flex: 1, overflow: 'auto', px: 2, py: 2, maxHeight: 360 }}>
        {messages.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            {genticPlaygroundPage.chatEmptyState}
          </Typography>
        ) : (
          <Stack spacing={1.5}>
            {messages.map((m) => (
              <Box
                key={m.id}
                sx={{
                  alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
                  maxWidth: '85%',
                  px: 1.5,
                  py: 1,
                  borderRadius: 1,
                  bgcolor: m.role === 'user' ? 'primary.main' : 'action.hover',
                  color: m.role === 'user' ? 'primary.contrastText' : 'text.primary',
                }}
              >
                <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
                  {m.text}
                </Typography>
              </Box>
            ))}
            {busy ? (
              <Stack direction="row" spacing={1} alignItems="center">
                <CircularProgress size={16} />
                <Typography variant="caption" color="text.secondary">
                  Agent is thinking…
                </Typography>
              </Stack>
            ) : null}
            <div ref={endRef} />
          </Stack>
        )}
      </Box>

      {error ? (
        <Alert severity="error" sx={{ mx: 2, mb: 1 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      ) : null}

      <Stack direction="row" spacing={1} sx={{ p: 2, borderTop: 1, borderColor: 'divider' }}>
        <OutlinedField
          id={genticFormIds.playgroundChatInput}
          label="Message"
          size="small"
          fullWidth
          multiline
          maxRows={4}
          value={input}
          disabled={busy}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              void sendMessage();
            }
          }}
        />
        <IconButton
          color="primary"
          aria-label="Send message"
          disabled={busy || !input.trim()}
          onClick={() => void sendMessage()}
        >
          <SendIcon />
        </IconButton>
      </Stack>
    </Paper>
  );
}
