'use client';

import * as React from 'react';
import Script from 'next/script';
import { Alert, Box, CircularProgress } from '@mui/material';
import {
  readAskableWsMultiSessionMintRuntime,
  type AskableWsMultiSessionMintRuntime,
} from '@repo/lib/widget/askable-ws-multi-session-mint';
import {
  isPlaygroundWsMultiEnabled,
  playgroundWsMultiSessionEndpoint,
} from '@/lib/gentic/playground/ws-multi-feature-flag';
import { useAuth } from '@/contexts/AuthContext';
import { generateWidgetFingerprint } from '@/lib/gentic/playground/widget-fingerprint';

type PlaygroundWsMultiEmbedProps = {
  agentId: string;
};

type AskableWsMultiBootstrap = {
  init: () => Promise<void>;
  destroy: () => void;
};

declare global {
  interface Window {
    initAskableWSMultiWidget?: (config: Record<string, unknown>) => AskableWsMultiBootstrap;
    __ASKABLE_WS_MULTI_SESSION_MINT__?: AskableWsMultiSessionMintRuntime;
  }
}

export default function PlaygroundWsMultiEmbed({ agentId }: PlaygroundWsMultiEmbedProps) {
  const { getAuthHeaders } = useAuth();
  const [scriptReady, setScriptReady] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const containerId = React.useId().replace(/:/g, '');
  const bootstrapRef = React.useRef<AskableWsMultiBootstrap | null>(null);

  const widgetScriptUrl = `${
    process.env.NEXT_PUBLIC_ASKABLE_WIDGET_BASE_URL?.trim() ||
    (process.env.NODE_ENV === 'production' ? 'https://askable.gentic.in' : 'http://localhost:3000')
  }/askable-ws-multi.js`;

  React.useEffect(() => {
    if (!isPlaygroundWsMultiEnabled() || !scriptReady) {
      return undefined;
    }

    let cancelled = false;

    const mountWidget = async () => {
      setLoading(true);
      setError(null);
      bootstrapRef.current?.destroy();
      bootstrapRef.current = null;

      try {
        const fingerprint = await generateWidgetFingerprint();
        const headers = getAuthHeaders();
        window.__ASKABLE_WS_MULTI_SESSION_MINT__ = {
          sessionEndpoint: playgroundWsMultiSessionEndpoint,
          getSessionMintHeaders: () => getAuthHeaders(),
        };

        const init = window.initAskableWSMultiWidget;
        if (!init) {
          throw new Error('askable-ws-multi bundle did not expose initAskableWSMultiWidget');
        }

        if (cancelled) {
          return;
        }

        const widget = init({
          siteId: agentId,
          sessionEndpoint: playgroundWsMultiSessionEndpoint,
          sessionMintHeaders: headers,
          layout: 'panel',
          defaultInteractionMode: 'text',
          themeId: 'dashboard',
          enableAttachments: true,
          enableWorkflowStatus: true,
          enableLiveVideo: true,
          embed: true,
          operatorEmbed: true,
          startCollapsed: false,
          embedContainer: `#${containerId}`,
          fingerprint,
        });
        bootstrapRef.current = widget;
        await widget.init();
      } catch (mountError) {
        if (!cancelled) {
          setError(mountError instanceof Error ? mountError.message : 'Failed to load live preview');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void mountWidget();

    return () => {
      cancelled = true;
      bootstrapRef.current?.destroy();
      bootstrapRef.current = null;
      if (readAskableWsMultiSessionMintRuntime() === window.__ASKABLE_WS_MULTI_SESSION_MINT__) {
        delete window.__ASKABLE_WS_MULTI_SESSION_MINT__;
      }
    };
  }, [agentId, containerId, getAuthHeaders, scriptReady]);

  if (!isPlaygroundWsMultiEnabled()) {
    return null;
  }

  return (
    <Box sx={{ position: 'relative', minHeight: 480 }}>
      <Script
        src={widgetScriptUrl}
        strategy="afterInteractive"
        onReady={() => setScriptReady(true)}
        onError={() => setError('Failed to load askable-ws-multi widget bundle')}
      />
      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress size={28} />
        </Box>
      ) : null}
      {error ? (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      ) : null}
      <Box id={containerId} sx={{ minHeight: loading ? 0 : 480, height: '100%', width: '100%' }} />
    </Box>
  );
}
