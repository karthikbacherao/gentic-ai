import React from 'react';
import { Box, Stack, Typography, IconButton, TextField, Paper, Button, Chip } from '@mui/material';
import MicIcon from '@mui/icons-material/Mic';
import SendIcon from '@mui/icons-material/Send';

export type AskableChatProps = {
  spacing?: 'compact' | 'dense' | 'standard';
  showFollowUps?: boolean;
  showVideos?: boolean;
  onSend: (message: string) => void;
  onToggleVoice?: () => void;
  isRecording?: boolean;
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  followUps?: string[];
  videos?: Array<{ id: string; title: string; thumbnailUrl: string; url: string }>;
};

const spacingToGap: Record<NonNullable<AskableChatProps['spacing']>, number> = {
  compact: 1,
  dense: 1.5,
  standard: 2.5,
};

export function AskableChat(props: AskableChatProps) {
  const { spacing = 'standard', showFollowUps = true, showVideos = false, onSend, onToggleVoice, isRecording, messages, followUps = [], videos = [] } = props;
  const [input, setInput] = React.useState('');

  const gap = spacingToGap[spacing];

  function handleSend() {
    const trimmed = input.trim();
    if (!trimmed) return;
    onSend(trimmed);
    setInput('');
  }

  return (
    <Stack spacing={gap} sx={{ width: '100%' }}>
      <Paper variant="outlined" sx={{ p: gap }}>
        <Stack spacing={gap}>
          {messages.map((m, i) => (
            <Box key={i} sx={{ display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
              <Paper sx={{ p: gap, maxWidth: '80%' }} variant={m.role === 'user' ? 'outlined' : 'elevation'}>
                <Typography variant="body1">{m.content}</Typography>
              </Paper>
            </Box>
          ))}
        </Stack>
      </Paper>

      {showFollowUps && followUps.length > 0 && (
        <Stack direction="row" spacing={1} flexWrap="wrap">
          {followUps.map((q) => (
            <Chip key={q} label={q} onClick={() => onSend(q)} sx={{ mr: 1, mb: 1 }} />
          ))}
        </Stack>
      )}

      {showVideos && videos.length > 0 && (
        <Stack spacing={1}>
          <Typography variant="subtitle1">Related Videos</Typography>
          <Stack direction="row" spacing={1} flexWrap="wrap">
            {videos.map((v) => (
              <Button key={v.id} href={v.url} target="_blank" rel="noreferrer" variant="outlined" sx={{ textTransform: 'none' }}>
                <img src={v.thumbnailUrl} alt={v.title} style={{ width: 48, height: 32, objectFit: 'cover', marginRight: 8 }} />
                {v.title}
              </Button>
            ))}
          </Stack>
        </Stack>
      )}

      <Stack direction="row" spacing={1}>
        <TextField fullWidth placeholder="Ask something..." value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
          }
        }} />
        <IconButton color={isRecording ? 'error' as any : 'default'} onClick={onToggleVoice} aria-label="voice">
          <MicIcon fontSize="small" />
        </IconButton>
        <IconButton color="primary" onClick={handleSend} aria-label="send">
          <SendIcon fontSize="small" />
        </IconButton>
      </Stack>
    </Stack>
  );
}

export default AskableChat;


