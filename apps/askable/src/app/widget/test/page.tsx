"use client";

import React from 'react';
import Script from 'next/script';
import { Box, Container, TextField, Button, Typography, Paper, Stack, Alert, FormControl, InputLabel, Select, MenuItem } from '@mui/material';

type WidgetType = 'widget' | 'askable' | 'askable-live' | 'askable-native' | 'askable-ws';

export default function WidgetTestPage() {
  const [widgetType, setWidgetType] = React.useState<WidgetType>('askable');
  const [siteId, setSiteId] = React.useState<string>('');
  const [apiBaseUrl, setApiBaseUrl] = React.useState<string>('');
  const [position, setPosition] = React.useState<string>('bottom-right');
  const [status, setStatus] = React.useState<string>('Idle');
  const [scriptLoaded, setScriptLoaded] = React.useState<boolean>(false);
  const [scriptError, setScriptError] = React.useState<string | null>(null);

  // Check if widget function is available
  const checkWidgetAvailable = React.useCallback(() => {
    const anyWindow = window as any;
    if (widgetType === 'askable-live') {
      return typeof anyWindow.initAskableLiveWidget === 'function';
    }
    if (widgetType === 'askable-native') {
      return typeof anyWindow.initAskableNativeWidget === 'function';
    }
    if (widgetType === 'askable-ws') {
      return typeof anyWindow.initAskableWSWidget === 'function';
    }
    return typeof anyWindow.initAskableWidget === 'function';
  }, [widgetType]);

  // Get script source based on widget type
  const getScriptSrc = React.useCallback(() => {
    if (widgetType === 'askable') return '/askable.js';
    if (widgetType === 'askable-live') return '/askable-live.js';
    if (widgetType === 'askable-native') return '/askable-native.js';
    if (widgetType === 'askable-ws') return '/askable-ws.js';
    return '/widget.js';
  }, [widgetType]);

  const handleInitWidget = React.useCallback(() => {
    if (!siteId) {
      setStatus('Please enter a siteId / agentId first');
      return;
    }

    if (!scriptLoaded) {
      setStatus('Widget script is still loading. Please wait...');
      return;
    }

    if (!checkWidgetAvailable()) {
      setStatus('Widget script not loaded. Check browser console for errors.');
      console.error('[WidgetTestPage] initAskableWidget function not found on window object');
      console.log('[WidgetTestPage] Available window properties:', Object.keys(window).filter(k => k.includes('askable') || k.includes('widget')));
      return;
    }

    try {
      const anyWindow = window as any;

      // Destroy existing widget instance if present
      if (widgetType === 'askable-live') {
        if (anyWindow.askableLiveWidget && typeof anyWindow.askableLiveWidget.destroy === 'function') {
          anyWindow.askableLiveWidget.destroy();
        }
        const widget = anyWindow.initAskableLiveWidget({
          siteId,
          apiBaseUrl: apiBaseUrl || undefined,
          position: (position || 'bottom-right') as any,
        });
        anyWindow.askableLiveWidget = widget;
      } else if (widgetType === 'askable-native') {
        if (anyWindow.askableNativeWidget && typeof anyWindow.askableNativeWidget.destroy === 'function') {
          anyWindow.askableNativeWidget.destroy();
        }
        const widget = anyWindow.initAskableNativeWidget({
          siteId,
          apiBaseUrl: apiBaseUrl || undefined,
          position: (position || 'bottom-right') as any,
        });
        anyWindow.askableNativeWidget = widget;
      } else if (widgetType === 'askable-ws') {
        if (anyWindow.askableWSWidget && typeof anyWindow.askableWSWidget.destroy === 'function') {
          anyWindow.askableWSWidget.destroy();
        }
        const widget = anyWindow.initAskableWSWidget({
          siteId,
          apiBaseUrl: apiBaseUrl || undefined,
          position: (position || 'bottom-right') as any,
        });
        anyWindow.askableWSWidget = widget;
      } else {
        if (anyWindow.askableWidget && typeof anyWindow.askableWidget.destroy === 'function') {
          anyWindow.askableWidget.destroy();
        }
        const widget = anyWindow.initAskableWidget({
          siteId,
          apiBaseUrl: apiBaseUrl || undefined,
          position: (position || 'bottom-right') as any,
        });
        anyWindow.askableWidget = widget;
      }

      setStatus('Widget initialized successfully! Click the floating mic button to test.');
    } catch (err: any) {
      console.error('[WidgetTestPage] Failed to init widget', err);
      setStatus(`Error: ${err?.message || 'Failed to initialize widget'}`);
    }
  }, [siteId, apiBaseUrl, position, scriptLoaded, checkWidgetAvailable, widgetType]);

  React.useEffect(() => {
    if (typeof window !== 'undefined' && !apiBaseUrl) {
      setApiBaseUrl(window.location.origin);
    }
  }, [apiBaseUrl]);

  // Reset script loading state when widget type changes
  React.useEffect(() => {
    setScriptLoaded(false);
    setScriptError(null);
    setStatus('Idle');
    // Destroy existing widget if any
    const anyWindow = window as any;
    if (anyWindow.askableWidget && typeof anyWindow.askableWidget.destroy === 'function') {
      anyWindow.askableWidget.destroy();
      anyWindow.askableWidget = null;
    }
    if (anyWindow.askableLiveWidget && typeof anyWindow.askableLiveWidget.destroy === 'function') {
      anyWindow.askableLiveWidget.destroy();
      anyWindow.askableLiveWidget = null;
    }
    if (anyWindow.askableNativeWidget && typeof anyWindow.askableNativeWidget.destroy === 'function') {
      anyWindow.askableNativeWidget.destroy();
      anyWindow.askableNativeWidget = null;
    }
    if (anyWindow.askableWSWidget && typeof anyWindow.askableWSWidget.destroy === 'function') {
      anyWindow.askableWSWidget.destroy();
      anyWindow.askableWSWidget = null;
    }
  }, [widgetType]);

  // Periodically check if script loaded (fallback)
  React.useEffect(() => {
    if (scriptLoaded) return;

    const checkInterval = setInterval(() => {
      if (checkWidgetAvailable()) {
        setScriptLoaded(true);
        clearInterval(checkInterval);
      }
    }, 500);

      // Stop checking after 10 seconds
      const timeout = setTimeout(() => {
        clearInterval(checkInterval);
        if (!checkWidgetAvailable()) {
          const scriptName = widgetType === 'askable' ? 'askable.js' : 
                            widgetType === 'askable-live' ? 'askable-live.js' : 
                            widgetType === 'askable-native' ? 'askable-native.js' :
                            widgetType === 'askable-ws' ? 'askable-ws.js' :
                            'widget.js';
          setScriptError(`Widget script failed to load. Make sure ${scriptName} exists in /public folder.`);
        }
      }, 10000);

    return () => {
      clearInterval(checkInterval);
      clearTimeout(timeout);
    };
  }, [scriptLoaded, checkWidgetAvailable, widgetType]);

  return (
    <>
      {/* Load the bundled widget script dynamically based on widget type */}
      <Script 
        key={widgetType} // Force reload when widget type changes
        src={getScriptSrc()}
        strategy="afterInteractive"
        onLoad={() => {
          console.log(`[WidgetTestPage] ${widgetType} widget script loaded`);
          if (checkWidgetAvailable()) {
            setScriptLoaded(true);
            const widgetName = widgetType === 'askable' ? 'Askable' : 
                              widgetType === 'askable-live' ? 'Askable Live' : 
                              widgetType === 'askable-native' ? 'Askable Native' :
                              widgetType === 'askable-ws' ? 'Askable WS' :
                              'Widget';
            setStatus(`${widgetName} script loaded. Ready to initialize.`);
          } else {
            const funcName = widgetType === 'askable-live' ? 'initAskableLiveWidget' : 
                            widgetType === 'askable-native' ? 'initAskableNativeWidget' :
                            widgetType === 'askable-ws' ? 'initAskableWSWidget' :
                            'initAskableWidget';
            setScriptError(`Script loaded but ${funcName} function not found.`);
          }
        }}
        onError={(e) => {
          console.error(`[WidgetTestPage] Failed to load ${widgetType} widget script`, e);
          const scriptName = widgetType === 'askable' ? 'askable.js' : 
                            widgetType === 'askable-live' ? 'askable-live.js' : 
                            widgetType === 'askable-native' ? 'askable-native.js' :
                            widgetType === 'askable-ws' ? 'askable-ws.js' :
                            'widget.js';
          setScriptError(`Failed to load ${scriptName}. Make sure it exists in /public folder.`);
          setStatus('Error loading widget script. Check console for details.');
        }}
      />

      <Container maxWidth="sm" sx={{ py: 6 }}>
        <Paper elevation={3} sx={{ p: 4, borderRadius: 3 }}>
          <Stack spacing={3}>
                  <Box>
                    <Typography variant="h4" gutterBottom>
                      Askable Widget Test Page
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Use this page to manually test the Askable voice widget. Choose a widget type, enter a valid siteId / agentId,
                      then click "Initialize Widget" and use the floating mic button that appears.
                    </Typography>
                  </Box>

                  <FormControl fullWidth>
                    <InputLabel>Widget Type</InputLabel>
                    <Select
                      value={widgetType}
                      label="Widget Type"
                      onChange={(e) => setWidgetType(e.target.value as WidgetType)}
                    >
                      <MenuItem value="askable">Askable (React + Hooks - Native)</MenuItem>
                      <MenuItem value="askable-native">Askable Native (React + Hooks - Refactored)</MenuItem>
                      <MenuItem value="askable-live">Askable Live (Vanilla JS - Live API)</MenuItem>
                      <MenuItem value="askable-ws">Askable WS (WebSocket Proxy - Backend Processing)</MenuItem>
                      <MenuItem value="widget">Widget (Vanilla JS - Native)</MenuItem>
                    </Select>
                  </FormControl>

                  {scriptError && (
                    <Alert severity="error">
                      {scriptError}
                      <br />
                      <Typography variant="caption" component="div" sx={{ mt: 1 }}>
                        {widgetType === 'askable' ? (
                          <>Run: <code>npm run build:askable</code> to build the askable widget</>
                        ) : widgetType === 'askable-native' ? (
                          <>Run: <code>npm run build:askable-native</code> to build the askable-native widget</>
                        ) : widgetType === 'askable-live' ? (
                          <>Run: <code>npm run build:askable-live</code> to build the askable-live widget</>
                        ) : widgetType === 'askable-ws' ? (
                          <>Run: <code>npm run widget-build:askable-ws</code> to build the askable-ws widget</>
                        ) : (
                          <>Run: <code>npm run build:widget</code> to build the widget</>
                        )}
                      </Typography>
                    </Alert>
                  )}

            {scriptLoaded && !scriptError && (
              <Alert severity="success">
                {widgetType === 'askable' ? 'Askable' : 
                 widgetType === 'askable-native' ? 'Askable Native' :
                 widgetType === 'askable-live' ? 'Askable Live' : 
                 widgetType === 'askable-ws' ? 'Askable WS' :
                 'Widget'} script loaded successfully!
              </Alert>
            )}

            <TextField
              label="Site ID / Agent ID"
              fullWidth
              value={siteId}
              onChange={(e) => setSiteId(e.target.value)}
              placeholder="e.g. askb-agent-id or tenant id"
            />

            <TextField
              label="API Base URL"
              fullWidth
              value={apiBaseUrl}
              onChange={(e) => setApiBaseUrl(e.target.value)}
              helperText="Defaults to current origin. Change if your API is hosted on a different domain."
            />

            <TextField
              label="Widget Position"
              fullWidth
              value={position}
              onChange={(e) => setPosition(e.target.value)}
              helperText="Options: bottom-right (default), bottom-left, top-right, top-left"
            />

            <Button
              variant="contained"
              color="primary"
              onClick={handleInitWidget}
            >
              Initialize Widget
            </Button>

            <Box>
              <Typography variant="subtitle2" gutterBottom>
                Status
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {status}
              </Typography>
            </Box>
          </Stack>
        </Paper>
      </Container>
    </>
  );
}


