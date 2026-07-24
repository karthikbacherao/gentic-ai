'use client';

import * as React from 'react';
import Script from 'next/script';
import { Box, Typography } from '@mui/material';
import { trackBookDemoScheduled } from '@/lib/utils/analytics';

type CalendlyEmbedProps = {
  url: string;
  /** Initial embed height; Calendly may grow further when resize is enabled. */
  minHeightPx?: number;
};

declare global {
  interface Window {
    Calendly?: {
      initInlineWidget: (options: {
        url: string;
        parentElement: HTMLElement;
        resize?: boolean;
      }) => void;
    };
  }
}

function isCalendlyOrigin(origin: string): boolean {
  try {
    const host = new URL(origin).hostname;
    return host === 'calendly.com' || host.endsWith('.calendly.com');
  } catch {
    return false;
  }
}

export default function CalendlyEmbed({ url, minHeightPx = 750 }: CalendlyEmbedProps) {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const scheduledRef = React.useRef(false);
  const [scriptReady, setScriptReady] = React.useState(false);

  React.useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (!isCalendlyOrigin(event.origin)) {
        return;
      }
      const data = event.data as { event?: string; payload?: Record<string, unknown> } | undefined;
      if (!data?.event || !data.event.startsWith('calendly.')) {
        return;
      }
      if (data.event === 'calendly.event_scheduled' && !scheduledRef.current) {
        scheduledRef.current = true;
        trackBookDemoScheduled({
          calendly_event: data.event,
        });
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  React.useEffect(() => {
    if (!scriptReady || !containerRef.current || !window.Calendly) {
      return;
    }
    containerRef.current.innerHTML = '';
    window.Calendly.initInlineWidget({
      url,
      parentElement: containerRef.current,
      resize: true,
    });
  }, [scriptReady, url]);

  return (
    <>
      <Script
        src="https://assets.calendly.com/assets/external/widget.js"
        strategy="afterInteractive"
        onLoad={() => setScriptReady(true)}
      />
      <Box
        ref={containerRef}
        className="calendly-inline-widget"
        data-url={url}
        data-resize="true"
        sx={{
          width: '100%',
          minWidth: 320,
          // Calendly requires an explicit height on the parent; minHeight alone leaves
          // a tall empty box with a short iframe at the top.
          height: minHeightPx,
          minHeight: minHeightPx,
          borderRadius: 2,
          overflow: 'visible',
          bgcolor: '#fff',
          '& iframe': {
            width: '100% !important',
            height: '100% !important',
            minHeight: `${minHeightPx}px !important`,
          },
        }}
      />
      {!scriptReady ? (
        <Typography sx={{ mt: 2, color: 'text.secondary', textAlign: 'center' }}>
          Loading scheduler…
        </Typography>
      ) : null}
    </>
  );
}
