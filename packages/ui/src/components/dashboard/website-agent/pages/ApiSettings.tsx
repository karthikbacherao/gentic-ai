// @ts-nocheck
"use client";

import React from 'react';
import { useRouter } from 'next/navigation';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Button,
  TextField,
  Chip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Switch,
  FormControlLabel,
  Alert,
  AlertTitle,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
} from '@mui/material';
import {
  Add,
  Edit,
  Delete,
  ContentCopy,
  Visibility,
  VisibilityOff,
  Refresh,
  Api,
  Webhook,
  Security,
} from '@mui/icons-material';
import { DataGrid, GridColDef } from '@mui/x-data-grid';

interface ApiSettingsProps {
  variant?: 'standard' | 'compact' | 'dense';
}

interface ApiKey {
  id: string;
  name: string;
  key: string;
  permissions: string[];
  status: 'active' | 'inactive';
  createdAt: string;
  lastUsed: string;
}

interface Webhook {
  id: string;
  name: string;
  url: string;
  events: string[];
  status: 'active' | 'inactive';
  createdAt: string;
  lastTriggered: string;
}

const mockApiKeys: ApiKey[] = [
  {
    id: '1',
    name: 'Production API Key',
    key: 'sk_live_1234567890abcdef',
    permissions: ['read', 'write'],
    status: 'active',
    createdAt: '2024-01-15',
    lastUsed: '2 minutes ago',
  },
  {
    id: '2',
    name: 'Development API Key',
    key: 'sk_test_abcdef1234567890',
    permissions: ['read'],
    status: 'active',
    createdAt: '2024-01-10',
    lastUsed: '1 hour ago',
  },
];

const mockWebhooks: Webhook[] = [
  {
    id: '1',
    name: 'Conversation Events',
    url: 'https://api.example.com/webhooks/conversations',
    events: ['conversation.started', 'conversation.ended'],
    status: 'active',
    createdAt: '2024-01-15',
    lastTriggered: '5 minutes ago',
  },
  {
    id: '2',
    name: 'Agent Updates',
    url: 'https://api.example.com/webhooks/agents',
    events: ['agent.created', 'agent.updated'],
    status: 'inactive',
    createdAt: '2024-01-10',
    lastTriggered: 'Never',
  },
];

export default function ApiSettings({ variant = 'standard' }: ApiSettingsProps) {
  const spacing = variant === 'compact' ? 2 : variant === 'dense' ? 1 : 3;
  const router = useRouter();
  const [apiKeys, setApiKeys] = React.useState<ApiKey[]>(mockApiKeys);
  const [webhooks, setWebhooks] = React.useState<Webhook[]>(mockWebhooks);
  const [showApiKeyDialog, setShowApiKeyDialog] = React.useState(false);
  const [showWebhookDialog, setShowWebhookDialog] = React.useState(false);
  const [showApiKey, setShowApiKey] = React.useState<Record<string, boolean>>({});
  const [newApiKey, setNewApiKey] = React.useState({
    name: '',
    permissions: [] as string[],
  });
  const [newWebhook, setNewWebhook] = React.useState({
    name: '',
    url: '',
    events: [] as string[],
  });

  const handleCreateApiKey = () => {
    const apiKey: ApiKey = {
      id: Date.now().toString(),
      name: newApiKey.name,
      key: `sk_${Math.random().toString(36).substring(2, 15)}`,
      permissions: newApiKey.permissions,
      status: 'active',
      createdAt: new Date().toISOString().split('T')[0],
      lastUsed: 'Never',
    };
    setApiKeys(prev => [...prev, apiKey]);
    setNewApiKey({ name: '', permissions: [] });
    setShowApiKeyDialog(false);
  };

  const handleCreateWebhook = () => {
    const webhook: Webhook = {
      id: Date.now().toString(),
      name: newWebhook.name,
      url: newWebhook.url,
      events: newWebhook.events,
      status: 'active',
      createdAt: new Date().toISOString().split('T')[0],
      lastTriggered: 'Never',
    };
    setWebhooks(prev => [...prev, webhook]);
    setNewWebhook({ name: '', url: '', events: [] });
    setShowWebhookDialog(false);
  };

  const handleCopyApiKey = (key: string) => {
    navigator.clipboard.writeText(key);
  };

  const handleToggleApiKeyVisibility = (id: string) => {
    setShowApiKey(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleDeleteApiKey = (id: string) => {
    setApiKeys(prev => prev.filter(key => key.id !== id));
  };

  const handleDeleteWebhook = (id: string) => {
    setWebhooks(prev => prev.filter(webhook => webhook.id !== id));
  };

  const apiKeysColumns: GridColDef[] = [
    {
      field: 'name',
      headerName: 'Name',
      width: 200,
    },
    {
      field: 'key',
      headerName: 'API Key',
      width: 300,
      renderCell: (params) => (
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <Typography variant="body2" sx={{ fontFamily: 'monospace', mr: 1 }}>
            {showApiKey[params.row.id] ? params.value : '••••••••••••••••'}
          </Typography>
          <IconButton
            size="small"
            onClick={() => handleToggleApiKeyVisibility(params.row.id)}
          >
            {showApiKey[params.row.id] ? <VisibilityOff /> : <Visibility />}
          </IconButton>
          <IconButton
            size="small"
            onClick={() => handleCopyApiKey(params.value)}
          >
            <ContentCopy />
          </IconButton>
        </Box>
      ),
    },
    {
      field: 'permissions',
      headerName: 'Permissions',
      width: 150,
      renderCell: (params) => (
        <Box sx={{ display: 'flex', gap: 0.5 }}>
          {params.value.map((permission: string) => (
            <Chip key={permission} label={permission} size="small" />
          ))}
        </Box>
      ),
    },
    {
      field: 'status',
      headerName: 'Status',
      width: 100,
      renderCell: (params) => (
        <Chip
          label={params.value}
          color={params.value === 'active' ? 'success' : 'default'}
          size="small"
        />
      ),
    },
    {
      field: 'lastUsed',
      headerName: 'Last Used',
      width: 150,
    },
    {
      field: 'actions',
      headerName: 'Actions',
      width: 100,
      sortable: false,
      renderCell: (params) => (
        <IconButton
          size="small"
          onClick={() => handleDeleteApiKey(params.row.id)}
        >
          <Delete />
        </IconButton>
      ),
    },
  ];

  const webhooksColumns: GridColDef[] = [
    {
      field: 'name',
      headerName: 'Name',
      width: 200,
    },
    {
      field: 'url',
      headerName: 'URL',
      width: 300,
      renderCell: (params) => (
        <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
          {params.value}
        </Typography>
      ),
    },
    {
      field: 'events',
      headerName: 'Events',
      width: 200,
      renderCell: (params) => (
        <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
          {params.value.map((event: string) => (
            <Chip key={event} label={event} size="small" />
          ))}
        </Box>
      ),
    },
    {
      field: 'status',
      headerName: 'Status',
      width: 100,
      renderCell: (params) => (
        <Chip
          label={params.value}
          color={params.value === 'active' ? 'success' : 'default'}
          size="small"
        />
      ),
    },
    {
      field: 'lastTriggered',
      headerName: 'Last Triggered',
      width: 150,
    },
    {
      field: 'actions',
      headerName: 'Actions',
      width: 100,
      sortable: false,
      renderCell: (params) => (
        <IconButton
          size="small"
          onClick={() => handleDeleteWebhook(params.row.id)}
        >
          <Delete />
        </IconButton>
      ),
    },
  ];

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' }, mx: 'auto', overflowX: 'hidden', p: spacing }}>
      <Typography variant="h4" gutterBottom sx={{ mb: spacing * 2 }}>
        API & Integrations
      </Typography>

      <Typography variant="body1" color="text.secondary" sx={{ mb: spacing * 3 }}>
        Manage API keys, webhooks, and{' '}
        <Button 
          variant="text" 
          size="small" 
          onClick={() => router.push('/website-agent/integrations')}
          sx={{ p: 0, minWidth: 'auto', textTransform: 'none' }}
        >
          third-party integrations
        </Button>{' '}
        for your agents.
      </Typography>

      <Grid container spacing={spacing} sx={{ width: '100%', overflowX: 'hidden' }}>
        {/* API Keys */}
        <Grid size={{ xs: 12 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: spacing * 2 }}>
                <Typography variant="h6">
                  API Keys
                </Typography>
                <Button
                  variant="contained"
                  startIcon={<Add />}
                  onClick={() => setShowApiKeyDialog(true)}
                >
                  Create API Key
                </Button>
              </Box>
              <DataGrid
                rows={apiKeys}
                columns={apiKeysColumns}
                initialState={{
                  pagination: {
                    paginationModel: { page: 0, pageSize: 10 },
                  },
                }}
                pageSizeOptions={[5, 10, 25]}
                disableRowSelectionOnClick
                sx={{
                  border: 'none',
                  '& .MuiDataGrid-cell': {
                    borderBottom: '1px solid',
                    borderColor: 'divider',
                  },
                }}
              />
            </CardContent>
          </Card>
        </Grid>

        {/* Webhooks */}
        <Grid size={{ xs: 12 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: spacing * 2 }}>
                <Typography variant="h6">
                  Webhooks
                </Typography>
                <Button
                  variant="contained"
                  startIcon={<Add />}
                  onClick={() => setShowWebhookDialog(true)}
                >
                  Create Webhook
                </Button>
              </Box>
              <DataGrid
                rows={webhooks}
                columns={webhooksColumns}
                initialState={{
                  pagination: {
                    paginationModel: { page: 0, pageSize: 10 },
                  },
                }}
                pageSizeOptions={[5, 10, 25]}
                disableRowSelectionOnClick
                sx={{
                  border: 'none',
                  '& .MuiDataGrid-cell': {
                    borderBottom: '1px solid',
                    borderColor: 'divider',
                  },
                }}
              />
            </CardContent>
          </Card>
        </Grid>

        {/* Security Information */}
        <Grid size={{ xs: 12 }}>
          <Alert severity="warning">
            <AlertTitle>Security Notice</AlertTitle>
            Keep your API keys secure and never share them publicly. 
            Rotate keys regularly and use different keys for different environments.
          </Alert>
        </Grid>
      </Grid>

      {/* Create API Key Dialog */}
      <Dialog open={showApiKeyDialog} onClose={() => setShowApiKeyDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Create API Key</DialogTitle>
        <DialogContent>
          <Grid container spacing={spacing} sx={{ mt: 1 }}>
            <Grid size={{ xs: 12 }}>
              <TextField
                fullWidth
                label="Key Name"
                value={newApiKey.name}
                onChange={(e) => setNewApiKey(prev => ({ ...prev, name: e.target.value }))}
                placeholder="e.g., Production API Key"
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <FormControl fullWidth>
                <InputLabel>Permissions</InputLabel>
                <Select
                  multiple
                  value={newApiKey.permissions}
                  label="Permissions"
                  onChange={(e) => setNewApiKey(prev => ({ ...prev, permissions: e.target.value as string[] }))}
                >
                  <MenuItem value="read">Read</MenuItem>
                  <MenuItem value="write">Write</MenuItem>
                  <MenuItem value="admin">Admin</MenuItem>
                </Select>
              </FormControl>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowApiKeyDialog(false)}>Cancel</Button>
          <Button 
            variant="contained" 
            onClick={handleCreateApiKey}
            disabled={!newApiKey.name}
          >
            Create Key
          </Button>
        </DialogActions>
      </Dialog>

      {/* Create Webhook Dialog */}
      <Dialog open={showWebhookDialog} onClose={() => setShowWebhookDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Create Webhook</DialogTitle>
        <DialogContent>
          <Grid container spacing={spacing} sx={{ mt: 1 }}>
            <Grid size={{ xs: 12 }}>
              <TextField
                fullWidth
                label="Webhook Name"
                value={newWebhook.name}
                onChange={(e) => setNewWebhook(prev => ({ ...prev, name: e.target.value }))}
                placeholder="e.g., Conversation Events"
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <TextField
                fullWidth
                label="Webhook URL"
                value={newWebhook.url}
                onChange={(e) => setNewWebhook(prev => ({ ...prev, url: e.target.value }))}
                placeholder="https://your-domain.com/webhook"
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <FormControl fullWidth>
                <InputLabel>Events</InputLabel>
                <Select
                  multiple
                  value={newWebhook.events}
                  label="Events"
                  onChange={(e) => setNewWebhook(prev => ({ ...prev, events: e.target.value as string[] }))}
                >
                  <MenuItem value="conversation.started">Conversation Started</MenuItem>
                  <MenuItem value="conversation.ended">Conversation Ended</MenuItem>
                  <MenuItem value="agent.created">Agent Created</MenuItem>
                  <MenuItem value="agent.updated">Agent Updated</MenuItem>
                </Select>
              </FormControl>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowWebhookDialog(false)}>Cancel</Button>
          <Button 
            variant="contained" 
            onClick={handleCreateWebhook}
            disabled={!newWebhook.name || !newWebhook.url}
          >
            Create Webhook
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
} 