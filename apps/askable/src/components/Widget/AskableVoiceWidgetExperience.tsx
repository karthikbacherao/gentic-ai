"use client";

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Box, CircularProgress, IconButton, Typography } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import AskableVoiceDemoAgent from '../DemoAgent/AskableVoiceDemoAgent';

type WidgetConfigResponse = {
  agentId: string;
  themeId: string;
  theme: {
    id: string;
    name: string;
    surface: string;
    panel: string;
    accent: string;
    text: string;
    overlay: string;
    button: string;
  };
  copy: {
    id: string;
    title: string;
    greeting: string;
    initialPrompt: string;
  };
};

type WidgetState =
  | { status: 'loading'; data?: undefined; error?: undefined }
  | { status: 'ready'; data: WidgetConfigResponse; error?: undefined }
  | { status: 'error'; data?: undefined; error: string };

export interface AskableVoiceWidgetExperienceProps {
  agentId?: string;
  themeId?: string;
}

export function AskableVoiceWidgetExperience({
  agentId,
  themeId,
}: AskableVoiceWidgetExperienceProps) {
  const [state, setState] = useState<WidgetState>({ status: 'loading' });

  useEffect(() => {
    let isActive = true;
    const controller = new AbortController();
    const params = new URLSearchParams();
    if (agentId) params.set('agentId', agentId);
    if (themeId) params.set('theme', themeId);

    const endpoint = params.toString()
      ? `/api/widget/config?${params.toString()}`
      : '/api/widget/config';

    fetch(endpoint, {
      signal: controller.signal,
      headers: { 'x-askable-widget': '1' },
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`Failed to load widget config (${response.status})`);
        }
        return response.json();
      })
      .then((data: WidgetConfigResponse) => {
        if (!isActive) return;
        setState({ status: 'ready', data });
      })
      .catch((error) => {
        if (!isActive && error.name === 'AbortError') return;
        setState({
          status: 'error',
          error:
            error instanceof Error
              ? error.message
              : 'Unable to load widget configuration',
        });
      });

    return () => {
      isActive = false;
      controller.abort();
    };
  }, [agentId, themeId]);

  const handleRequestClose = useCallback(() => {
    if (typeof window === 'undefined') return;
    window.parent?.postMessage({ type: 'ASKABLE_WIDGET_CLOSE' }, '*');
  }, []);

  const renderContent = useMemo(() => {
    if (state.status === 'loading') {
      return (
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            gap: 2,
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: '100vh',
          }}
        >
          <CircularProgress size={32} />
          <Typography variant="body2" color="text.secondary">
            Preparing Askable voice agent...
          </Typography>
        </Box>
      );
    }

    if (state.status === 'error') {
      return (
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            gap: 1,
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: '100vh',
            textAlign: 'center',
            px: 3,
          }}
        >
          <Typography variant="h6">Unable to load</Typography>
          <Typography variant="body2" color="text.secondary">
            {state.error}
          </Typography>
        </Box>
      );
    }

    const { theme, copy } = state.data;
    const contextBuilder = (language?: string) =>
      `${copy.greeting} Current visitor language: ${language || 'en-US'}.`;

    return (
      <Box
        sx={{
          minHeight: '100vh',
          background: theme.surface,
          color: theme.text,
          position: 'relative',
          px: { xs: 2, sm: 4 },
          py: { xs: 2, sm: 3 },
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Box
          sx={{
            width: '100%',
            maxWidth: 520,
            borderRadius: 4,
            background: theme.panel,
            border: `1px solid ${theme.accent}33`,
            boxShadow: `0 24px 60px -32px ${theme.accent}aa`,
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              px: 3,
              py: 2,
              borderBottom: `1px solid ${theme.accent}22`,
            }}
          >
            <Box>
              <Typography variant="overline" color={theme.accent}>
                {copy.title}
              </Typography>
              <Typography variant="h6" sx={{ color: theme.text }}>
                Askable Voice Agent
              </Typography>
            </Box>
            <IconButton
              size="small"
              onClick={handleRequestClose}
              sx={{
                color: theme.text,
                background: `${theme.accent}22`,
                '&:hover': { background: `${theme.accent}33` },
              }}
              aria-label="Close Askable widget"
            >
              <CloseIcon fontSize="small" />
            </IconButton>
          </Box>
          <Box sx={{ p: { xs: 2, sm: 3 } }}>
            <AskableVoiceDemoAgent
              hideTitle
              buildContext={contextBuilder}
              initialPrompt={copy.initialPrompt}
              themeId={theme.id}
            />
          </Box>
        </Box>
      </Box>
    );
  }, [handleRequestClose, state]);

  return renderContent;
}

export default AskableVoiceWidgetExperience;


