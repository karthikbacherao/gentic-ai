import React from 'react';
import { Box, Stack, Typography, TextField, Paper, Button, Chip, IconButton } from '@mui/material';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import MicIcon from '@mui/icons-material/Mic';
import SendIcon from '@mui/icons-material/Send';

export type AskableQnAProps = {
  spacing?: 'compact' | 'dense' | 'standard';
  showFollowUps?: boolean;
  showVideos?: boolean;
  isRecording?: boolean;
  onToggleVoice?: () => void;
  onAsk: (query: string) => void;
  onFollowUp: (query: string) => void;
  answer?: { content: string } | null;
  followUps?: string[];
  videos?: Array<{ id: string; title: string; thumbnailUrl: string; url: string }>;
};

const spacingToGap: Record<'compact' | 'dense' | 'standard', number> = {
  compact: 1,
  dense: 1.5,
  standard: 2.5,
};

export function AskableQnA(props: AskableQnAProps) {
  const { spacing = 'standard', showFollowUps = true, showVideos = false, isRecording, onToggleVoice, onAsk, onFollowUp, answer, followUps = [], videos = [] } = props;
  const [topQuery, setTopQuery] = React.useState('');
  const [followUpQuery, setFollowUpQuery] = React.useState('');

  const gap = spacingToGap[spacing];

  const submitTop = () => {
    const q = topQuery.trim();
    if (!q) return;
    onAsk(q);
  };
  const submitFollowUp = () => {
    const q = followUpQuery.trim();
    if (!q) return;
    onFollowUp(q);
    setFollowUpQuery('');
  };

  return (
    <Stack spacing={gap} sx={{ width: '100%' }}>
      <Paper variant="outlined" sx={{ p: gap }}>
        <Stack spacing={1.5} direction={{ xs: 'column', sm: 'row' }}>
          <TextField
            fullWidth
            placeholder="Ask a question or search..."
            value={topQuery}
            onChange={(e) => setTopQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                submitTop();
              }
            }}
          />
          <Stack direction="row" spacing={1} alignItems="center">
            <IconButton color={isRecording ? 'error' as any : 'default'} onClick={onToggleVoice} aria-label="voice">
              <MicIcon fontSize="small" />
            </IconButton>
            <IconButton color="primary" onClick={submitTop} aria-label="ask">
              <SendIcon fontSize="small" />
            </IconButton>
          </Stack>
        </Stack>
      </Paper>

      <Paper variant="outlined" sx={{ p: gap, minHeight: 160 }}>
        {answer?.content ? (
          <Box sx={{
            '& code': { bgcolor: 'action.hover', px: 0.5, py: 0.25, borderRadius: 0.5, fontFamily: 'monospace', fontSize: '0.9em' },
            '& pre': { bgcolor: 'action.hover', p: 1.5, borderRadius: 1, overflow: 'auto' },
            '& table': { borderCollapse: 'collapse', width: '100%' },
            '& th, & td': { border: '1px solid', borderColor: 'divider', px: 1, py: 0.5 }
          }}>
            {(ReactMarkdown as any)({ remarkPlugins: [remarkGfm], children: answer.content })}
          </Box>
        ) : (
          <Typography variant="body2" color="text.secondary">Your answer will appear here.</Typography>
        )}
      </Paper>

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

      <Stack spacing={1}>
        {showFollowUps && followUps.length > 0 && (
          <Stack direction="row" spacing={1} flexWrap="wrap">
            {followUps.map((q) => (
              <Chip key={q} label={q} onClick={() => onFollowUp(q)} sx={{ mr: 1, mb: 1 }} />
            ))}
          </Stack>
        )}

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
          <TextField
            fullWidth
            placeholder="Ask a follow-up question..."
            value={followUpQuery}
            onChange={(e) => setFollowUpQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                submitFollowUp();
              }
            }}
          />
          <Button onClick={submitFollowUp} variant="contained" startIcon={<SendIcon fontSize="small" />}>Ask</Button>
        </Stack>
      </Stack>
    </Stack>
  );
}

export default AskableQnA;


