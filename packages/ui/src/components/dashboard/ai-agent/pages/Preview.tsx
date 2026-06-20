// @ts-nocheck
"use client";

import * as React from 'react';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import Switch from '@mui/material/Switch';
import FormControlLabel from '@mui/material/FormControlLabel';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import SettingsIcon from '@mui/icons-material/Settings';
import PreviewIcon from '@mui/icons-material/Preview';
import CodeIcon from '@mui/icons-material/Code';
import DownloadIcon from '@mui/icons-material/Download';
import LiveAgentPreview from '../components/LiveAgentPreview';
import { useSearchParams } from 'next/navigation';
import Stack from '@mui/material/Stack';

interface PreviewProps {
  agentId?: string;
  title?: string;
  subtitle?: string;
  agentName?: string;
  agentDescription?: string;
  agents?: Array<{ id: string; name: string; status?: string }>;
  onAgentChange?: (agentId: string) => void;
  embedNote?: string;
  widgetEmbedUrl?: string;
  previewPanel?: React.ReactNode;
  statusChip?: string;
}

export default function Preview({
  agentId: propAgentId,
  title = 'Agent Preview & Testing',
  subtitle,
  agentName: propAgentName,
  agentDescription: propAgentDescription,
  agents,
  onAgentChange,
  embedNote,
  widgetEmbedUrl,
  previewPanel,
  statusChip,
}: PreviewProps = {}) {
  const searchParams = useSearchParams();
  const urlAgentId = searchParams.get('agentId');
  const finalAgentId = propAgentId || urlAgentId || agents?.[0]?.id || 'demo-agent';
  const [isFullscreen, setIsFullscreen] = React.useState(false);
  const [agentName, setAgentName] = React.useState(propAgentName ?? 'Customer Support Bot');
  const [agentDescription, setAgentDescription] = React.useState(
    propAgentDescription ?? 'Your friendly AI assistant for customer support',
  );
  const [agentTheme, setAgentTheme] = React.useState('default');
  const [showAvatar, setShowAvatar] = React.useState(true);
  const [enableVoice, setEnableVoice] = React.useState(false);
  const [embedCode, setEmbedCode] = React.useState('');

  React.useEffect(() => {
    if (propAgentName) setAgentName(propAgentName);
  }, [propAgentName]);

  React.useEffect(() => {
    if (propAgentDescription) setAgentDescription(propAgentDescription);
  }, [propAgentDescription]);

  React.useEffect(() => {
    // Generate embed code
    const code = `<script>
  (function() {
    var script = document.createElement('script');
    script.src = 'https://askable.gentic.in/versions/latest/askable-ws.js';
    script.setAttribute('data-site-id', '${finalAgentId}');
    script.setAttribute('data-widget-type', 'ws');
    script.setAttribute('data-theme', '${agentTheme}');
    script.setAttribute('data-show-avatar', '${showAvatar}');
    document.head.appendChild(script);
  })();
</script>`;
    setEmbedCode(code);
  }, [finalAgentId, agentTheme, showAvatar]);

  const handleToggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

  const handleSettings = () => {
    // Handle settings
    console.log('Settings clicked');
  };

  const handleDownloadCode = () => {
    const blob = new Blob([embedCode], { type: 'text/javascript' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'agent-embed.js';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(embedCode);
  };

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' } }}>
      <Typography component="h2" variant="h6" sx={{ mb: subtitle ? 1 : 2 }}>
        {title}
      </Typography>
      {subtitle ? (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {subtitle}
        </Typography>
      ) : null}

      <Grid container spacing={3} columns={12}>
        {/* Preview Section */}
        <Grid size={{ xs: 12, lg: 8 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  Live Preview
                </Typography>
                <Box sx={{ display: 'flex', gap: 1 }}>
                  <Chip
                    label="Preview Mode"
                    color="info"
                    variant="outlined"
                    icon={<PreviewIcon />}
                  />
                  <Chip
                    label={`Agent ID: ${finalAgentId}`}
                    variant="outlined"
                    size="small"
                  />
                </Box>
              </Box>
              
              <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                {previewPanel ?? (
                  <LiveAgentPreview
                    agentId={finalAgentId}
                    agentName={agentName}
                    agentDescription={agentDescription}
                    isFullscreen={isFullscreen}
                    onToggleFullscreen={handleToggleFullscreen}
                    onSettings={handleSettings}
                  />
                )}
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Configuration Section */}
        <Grid size={{ xs: 12, lg: 4 }}>
          <Stack spacing={3}>
            {/* Agent Configuration */}
            <Card>
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                  Agent Configuration
                </Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  {agents && agents.length > 0 ? (
                    <FormControl size="small">
                      <InputLabel>Agent</InputLabel>
                      <Select
                        label="Agent"
                        value={finalAgentId}
                        onChange={(e) => onAgentChange?.(e.target.value)}
                      >
                        {agents.map((agent) => (
                          <MenuItem key={agent.id} value={agent.id}>
                            {agent.name}
                            {agent.status ? ` (${agent.status})` : ''}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  ) : null}
                  <TextField
                    label="Agent Name"
                    value={agentName}
                    onChange={(e) => setAgentName(e.target.value)}
                    size="small"
                  />
                  <TextField
                    label="Agent Description"
                    value={agentDescription}
                    onChange={(e) => setAgentDescription(e.target.value)}
                    size="small"
                    multiline
                    rows={2}
                  />
                  <FormControl size="small">
                    <InputLabel>Theme</InputLabel>
                    <Select
                      value={agentTheme}
                      label="Theme"
                      onChange={(e) => setAgentTheme(e.target.value)}
                    >
                      <MenuItem value="default">Default</MenuItem>
                      <MenuItem value="dark">Dark</MenuItem>
                      <MenuItem value="light">Light</MenuItem>
                      <MenuItem value="custom">Custom</MenuItem>
                    </Select>
                  </FormControl>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={showAvatar}
                        onChange={(e) => setShowAvatar(e.target.checked)}
                      />
                    }
                    label="Show Avatar"
                  />
                  <FormControlLabel
                    control={
                      <Switch
                        checked={enableVoice}
                        onChange={(e) => setEnableVoice(e.target.checked)}
                      />
                    }
                    label="Enable Voice"
                  />
                </Box>
              </CardContent>
            </Card>

            {/* Embed Code */}
            <Card>
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                  Embed Code
                </Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <TextField
                    multiline
                    rows={8}
                    value={embedCode}
                    onChange={(e) => setEmbedCode(e.target.value)}
                    size="small"
                    sx={{
                      '& .MuiInputBase-root': {
                        fontFamily: 'monospace',
                        fontSize: '0.75rem',
                      },
                    }}
                  />
                  <Box sx={{ display: 'flex', gap: 1 }}>
                    <Button
                      variant="outlined"
                      startIcon={<CodeIcon />}
                      onClick={handleCopyCode}
                      size="small"
                      sx={{ flex: 1 }}
                    >
                      Copy Code
                    </Button>
                    <Button
                      variant="outlined"
                      startIcon={<DownloadIcon />}
                      onClick={handleDownloadCode}
                      size="small"
                      sx={{ flex: 1 }}
                    >
                      Download
                    </Button>
                  </Box>
                </Box>
              </CardContent>
            </Card>

            {/* Testing Tools */}
            <Card>
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                  Testing Tools
                </Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <Button
                    variant="contained"
                    startIcon={<PreviewIcon />}
                    onClick={handleToggleFullscreen}
                    fullWidth
                  >
                    {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Preview'}
                  </Button>
                  <Button
                    variant="outlined"
                    startIcon={<SettingsIcon />}
                    onClick={handleSettings}
                    fullWidth
                  >
                    Agent Settings
                  </Button>
                </Box>
              </CardContent>
            </Card>

            {/* Status */}
            <Card>
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                  Status
                </Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography variant="body2" color="text.secondary">
                      Agent Status
                    </Typography>
                    <Chip label={statusChip ?? 'Active'} color="success" size="small" />
                  </Box>
                  {embedNote ? (
                    <Typography variant="caption" color="text.secondary">
                      {embedNote}
                    </Typography>
                  ) : null}
                  {widgetEmbedUrl ? (
                    <Button
                      size="small"
                      variant="outlined"
                      href={widgetEmbedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Open voice playground
                    </Button>
                  ) : null}
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography variant="body2" color="text.secondary">
                      Last Updated
                    </Typography>
                    <Typography variant="body2">
                      {new Date().toLocaleDateString()}
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography variant="body2" color="text.secondary">
                      Conversations Today
                    </Typography>
                    <Typography variant="body2">
                      1,247
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Stack>
        </Grid>
      </Grid>
    </Box>
  );
} 