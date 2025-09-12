// @ts-nocheck
"use client";

import React from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Button,
  Avatar,
  Chip,
  Alert,
  AlertTitle,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  ListItemButton,
  Divider,
  LinearProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Switch,
  FormControlLabel,
  IconButton,
  InputAdornment,
  Tooltip,
} from '@mui/material';
import {
  Api,
  Add,
  Settings,
  Sync,
  CheckCircle,
  Error,
  Warning,
  TrendingUp,
  VpnKey,
  Link,
  Code,
  Webhook,
  Security,
  Visibility,
  VisibilityOff,
  ContentCopy,
  Refresh,
} from '@mui/icons-material';
import { DataGrid, GridColDef } from '@mui/x-data-grid';
import { LineChart, BarChart } from '@mui/x-charts';

interface ApiIntegrationsProps {
  variant?: 'standard' | 'compact' | 'dense';
}

interface ApiIntegration {
  id: string;
  name: string;
  type: 'webhook' | 'api' | 'custom';
  status: 'active' | 'inactive' | 'error' | 'pending';
  lastCall: string;
  totalCalls: number;
  successRate: number;
  avgResponseTime: string;
  dataTransferred: number;
  icon: React.ReactNode;
  color: string;
  endpoint: string;
  method: string;
}

interface ApiKey {
  id: string;
  name: string;
  key: string;
  status: 'active' | 'inactive' | 'expired';
  createdAt: string;
  lastUsed: string;
  permissions: string[];
  callsToday: number;
  callsTotal: number;
}

const apiIntegrations: ApiIntegration[] = [
  {
    id: 'webhook-1',
    name: 'Customer Data Sync',
    type: 'webhook',
    status: 'active',
    lastCall: '2 minutes ago',
    totalCalls: 1250,
    successRate: 98.5,
    avgResponseTime: '245ms',
    dataTransferred: 450,
    icon: <Webhook />,
    color: 'primary.main',
    endpoint: 'https://api.example.com/webhooks/customer-sync',
    method: 'POST',
  },
  {
    id: 'api-1',
    name: 'Payment Gateway',
    type: 'api',
    status: 'active',
    lastCall: '5 minutes ago',
    totalCalls: 890,
    successRate: 99.2,
    avgResponseTime: '180ms',
    dataTransferred: 320,
    icon: <Api />,
    color: 'success.main',
    endpoint: 'https://api.stripe.com/v1/charges',
    method: 'POST',
  },
  {
    id: 'custom-1',
    name: 'Inventory System',
    type: 'custom',
    status: 'active',
    lastCall: '1 hour ago',
    totalCalls: 650,
    successRate: 95.8,
    avgResponseTime: '420ms',
    dataTransferred: 280,
    icon: <Code />,
    color: 'secondary.main',
    endpoint: 'https://inventory.company.com/api/v2/stock',
    method: 'GET',
  },
  {
    id: 'webhook-2',
    name: 'Email Notifications',
    type: 'webhook',
    status: 'error',
    lastCall: '2 hours ago',
    totalCalls: 0,
    successRate: 0,
    avgResponseTime: '0ms',
    dataTransferred: 0,
    icon: <Webhook />,
    color: 'error.main',
    endpoint: 'https://email.service.com/webhook',
    method: 'POST',
  },
  {
    id: 'api-2',
    name: 'Analytics Platform',
    type: 'api',
    status: 'inactive',
    lastCall: 'Never',
    totalCalls: 0,
    successRate: 0,
    avgResponseTime: '0ms',
    dataTransferred: 0,
    icon: <Api />,
    color: 'warning.main',
    endpoint: 'https://analytics.google.com/api/events',
    method: 'POST',
  },
];

const apiKeys: ApiKey[] = [
  {
    id: 'key-1',
    name: 'Production API Key',
    key: 'sk_live_1234567890abcdef',
    status: 'active',
    createdAt: '2024-01-01',
    lastUsed: '2 minutes ago',
    permissions: ['read', 'write', 'webhooks'],
    callsToday: 1250,
    callsTotal: 45000,
  },
  {
    id: 'key-2',
    name: 'Development API Key',
    key: 'sk_test_abcdef1234567890',
    status: 'active',
    createdAt: '2024-01-15',
    lastUsed: '1 hour ago',
    permissions: ['read', 'write'],
    callsToday: 320,
    callsTotal: 12000,
  },
  {
    id: 'key-3',
    name: 'Webhook Key',
    key: 'whk_1234567890abcdef',
    status: 'active',
    createdAt: '2024-02-01',
    lastUsed: '5 minutes ago',
    permissions: ['webhooks'],
    callsToday: 890,
    callsTotal: 28000,
  },
  {
    id: 'key-4',
    name: 'Read-only Key',
    key: 'sk_read_abcdef1234567890',
    status: 'inactive',
    createdAt: '2024-01-10',
    lastUsed: '1 week ago',
    permissions: ['read'],
    callsToday: 0,
    callsTotal: 5000,
  },
];

const apiCallData = [
  { date: '2024-01-01', totalCalls: 1200, successCalls: 1180, errorCalls: 20 },
  { date: '2024-01-02', totalCalls: 1250, successCalls: 1230, errorCalls: 20 },
  { date: '2024-01-03', totalCalls: 1300, successCalls: 1280, errorCalls: 20 },
  { date: '2024-01-04', totalCalls: 1350, successCalls: 1330, errorCalls: 20 },
  { date: '2024-01-05', totalCalls: 1400, successCalls: 1380, errorCalls: 20 },
  { date: '2024-01-06', totalCalls: 1450, successCalls: 1430, errorCalls: 20 },
  { date: '2024-01-07', totalCalls: 1500, successCalls: 1480, errorCalls: 20 },
];

const integrationColumns: GridColDef[] = [
  {
    field: 'name',
    headerName: 'Integration',
    width: 200,
    renderCell: (params) => (
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Avatar sx={{ width: 32, height: 32, bgcolor: params.row.color }}>
          {params.row.icon}
        </Avatar>
        <Box>
          <Typography variant="subtitle2">{params.value}</Typography>
          <Typography variant="caption" color="text.secondary">
            {params.row.type.toUpperCase()}
          </Typography>
        </Box>
      </Box>
    ),
  },
  {
    field: 'status',
    headerName: 'Status',
    width: 120,
    renderCell: (params) => {
      const getStatusColor = (status: string) => {
        switch (status) {
          case 'active': return 'success';
          case 'inactive': return 'warning';
          case 'error': return 'error';
          case 'pending': return 'info';
          default: return 'default';
        }
      };
      const getStatusIcon = (status: string) => {
        switch (status) {
          case 'active': return <CheckCircle />;
          case 'inactive': return <Warning />;
          case 'error': return <Error />;
          case 'pending': return <Sync />;
          default: return <Warning />;
        }
      };
      return (
        <Chip
          icon={getStatusIcon(params.value)}
          label={params.value}
          size="small"
          color={getStatusColor(params.value) as any}
        />
      );
    },
  },
  {
    field: 'method',
    headerName: 'Method',
    width: 100,
    renderCell: (params) => (
      <Chip label={params.value} size="small" variant="outlined" />
    ),
  },
  {
    field: 'totalCalls',
    headerName: 'Total Calls',
    width: 120,
    renderCell: (params) => (
      <Typography variant="body2">
        {params.value.toLocaleString()}
      </Typography>
    ),
  },
  {
    field: 'successRate',
    headerName: 'Success Rate',
    width: 130,
    renderCell: (params) => (
      <Typography variant="body2">
        {params.value}%
      </Typography>
    ),
  },
  {
    field: 'avgResponseTime',
    headerName: 'Avg Response',
    width: 130,
  },
  {
    field: 'lastCall',
    headerName: 'Last Call',
    width: 150,
  },
  {
    field: 'actions',
    headerName: 'Actions',
    width: 200,
    renderCell: (params) => (
      <Box sx={{ display: 'flex', gap: 1 }}>
        <Button size="small" variant="outlined">
          <Settings sx={{ fontSize: 16 }} />
        </Button>
        <Button size="small" variant="outlined">
          <Sync sx={{ fontSize: 16 }} />
        </Button>
      </Box>
    ),
  },
];

const apiKeyColumns: GridColDef[] = [
  {
    field: 'name',
    headerName: 'API Key Name',
    width: 200,
  },
  {
    field: 'key',
    headerName: 'API Key',
    width: 300,
    renderCell: (params) => {
      const [showKey, setShowKey] = React.useState(false);
      const [copied, setCopied] = React.useState(false);

      const handleCopy = () => {
        navigator.clipboard.writeText(params.value);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      };

      return (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <TextField
            size="small"
            value={showKey ? params.value : '••••••••••••••••'}
            variant="outlined"
            InputProps={{
              readOnly: true,
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton onClick={() => setShowKey(!showKey)} size="small">
                    {showKey ? <VisibilityOff /> : <Visibility />}
                  </IconButton>
                  <Tooltip title={copied ? 'Copied!' : 'Copy key'}>
                    <IconButton onClick={handleCopy} size="small">
                      <ContentCopy />
                    </IconButton>
                  </Tooltip>
                </InputAdornment>
              ),
            }}
            sx={{ width: 200 }}
          />
        </Box>
      );
    },
  },
  {
    field: 'status',
    headerName: 'Status',
    width: 120,
    renderCell: (params) => {
      const getStatusColor = (status: string) => {
        switch (status) {
          case 'active': return 'success';
          case 'inactive': return 'warning';
          case 'expired': return 'error';
          default: return 'default';
        }
      };
      return (
        <Chip
          label={params.value}
          size="small"
          color={getStatusColor(params.value) as any}
        />
      );
    },
  },
  {
    field: 'permissions',
    headerName: 'Permissions',
    width: 200,
    renderCell: (params) => (
      <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
        {params.value.map((permission: string, idx: number) => (
          <Chip key={idx} label={permission} size="small" variant="outlined" />
        ))}
      </Box>
    ),
  },
  {
    field: 'callsToday',
    headerName: 'Calls Today',
    width: 120,
    renderCell: (params) => (
      <Typography variant="body2">
        {params.value.toLocaleString()}
      </Typography>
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
    width: 150,
    renderCell: (params) => (
      <Box sx={{ display: 'flex', gap: 1 }}>
        <Button size="small" variant="outlined">
          <Settings sx={{ fontSize: 16 }} />
        </Button>
        <Button size="small" variant="outlined">
          <Refresh sx={{ fontSize: 16 }} />
        </Button>
      </Box>
    ),
  },
];

export default function ApiIntegrations({ variant = 'standard' }: ApiIntegrationsProps) {
  const spacing = variant === 'compact' ? 2 : variant === 'dense' ? 1 : 3;
  const [showAddIntegrationDialog, setShowAddIntegrationDialog] = React.useState(false);
  const [showAddKeyDialog, setShowAddKeyDialog] = React.useState(false);
  const [selectedType, setSelectedType] = React.useState<string>('');

  const totalIntegrations = apiIntegrations.length;
  const activeIntegrations = apiIntegrations.filter(i => i.status === 'active').length;
  const totalApiCalls = apiIntegrations.reduce((sum, i) => sum + i.totalCalls, 0);
  const avgSuccessRate = apiIntegrations.filter(i => i.status === 'active').reduce((sum, i) => sum + i.successRate, 0) / apiIntegrations.filter(i => i.status === 'active').length;

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' }, mx: 'auto', overflowX: 'hidden', p: spacing }}>
      <Typography variant="h4" gutterBottom sx={{ mb: spacing * 2 }}>
        API Management
      </Typography>

      <Typography variant="body1" color="text.secondary" sx={{ mb: spacing * 3 }}>
        Manage custom API integrations, webhooks, and API keys for your AI agents.
      </Typography>

      {/* API Stats */}
      <Grid container spacing={spacing} sx={{ width: '100%', overflowX: 'hidden', mb: spacing * 3 }}>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="h4" gutterBottom>
                    {totalIntegrations}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Total Integrations
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: 'primary.main' }}>
                  <Api />
                </Avatar>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="h4" gutterBottom>
                    {activeIntegrations}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Active Integrations
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: 'success.main' }}>
                  <CheckCircle />
                </Avatar>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="h4" gutterBottom>
                    {totalApiCalls.toLocaleString()}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Total API Calls
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: 'info.main' }}>
                  <TrendingUp />
                </Avatar>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="h4" gutterBottom>
                    {avgSuccessRate.toFixed(1)}%
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Success Rate
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: 'warning.main' }}>
                  <Security />
                </Avatar>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Grid container spacing={spacing} sx={{ width: '100%', overflowX: 'hidden' }}>
        {/* API Integrations */}
        <Grid size={{ xs: 12, lg: 8 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: spacing * 2 }}>
                <Typography variant="h6">
                  API Integrations
                </Typography>
                <Button
                  variant="contained"
                  startIcon={<Add />}
                  onClick={() => setShowAddIntegrationDialog(true)}
                >
                  Add Integration
                </Button>
              </Box>
              <DataGrid
                rows={apiIntegrations}
                columns={integrationColumns}
                pageSize={10}
                rowsPerPageOptions={[10]}
                disableSelectionOnClick
                autoHeight
                sx={{
                  '& .MuiDataGrid-cell': {
                    borderBottom: 'none',
                  },
                  '& .MuiDataGrid-columnHeaders': {
                    borderBottom: '1px solid',
                    borderColor: 'divider',
                  },
                }}
              />
            </CardContent>
          </Card>

          {/* API Call Performance Chart */}
          <Card sx={{ mt: spacing * 2 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ mb: spacing * 2 }}>
                API Call Performance
              </Typography>
              <LineChart
                dataset={apiCallData}
                xAxis={[{ dataKey: 'date', scaleType: 'time' }]}
                series={[
                  { dataKey: 'totalCalls', label: 'Total Calls', color: 'primary.main' },
                  { dataKey: 'successCalls', label: 'Successful Calls', color: 'success.main' },
                  { dataKey: 'errorCalls', label: 'Error Calls', color: 'error.main' },
                ]}
                height={300}
              />
            </CardContent>
          </Card>
        </Grid>

        {/* API Keys */}
        <Grid size={{ xs: 12, lg: 4 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: spacing * 2 }}>
                <Typography variant="h6">
                  API Keys
                </Typography>
                <Button
                  variant="contained"
                  startIcon={<Add />}
                  onClick={() => setShowAddKeyDialog(true)}
                >
                  Create Key
                </Button>
              </Box>
              <DataGrid
                rows={apiKeys}
                columns={apiKeyColumns}
                pageSize={5}
                rowsPerPageOptions={[5]}
                disableSelectionOnClick
                autoHeight
                sx={{
                  '& .MuiDataGrid-cell': {
                    borderBottom: 'none',
                  },
                  '& .MuiDataGrid-columnHeaders': {
                    borderBottom: '1px solid',
                    borderColor: 'divider',
                  },
                }}
              />
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card sx={{ mt: spacing * 2 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ mb: spacing * 2 }}>
                Quick Actions
              </Typography>
              <List>
                <ListItem disablePadding>
                  <ListItemButton>
                    <ListItemIcon>
                      <Webhook />
                    </ListItemIcon>
                    <ListItemText primary="Create Webhook" secondary="Set up a new webhook endpoint" />
                  </ListItemButton>
                </ListItem>
                <ListItem disablePadding>
                  <ListItemButton>
                    <ListItemIcon>
                      <Api />
                    </ListItemIcon>
                    <ListItemText primary="Test API Connection" secondary="Verify API endpoints and credentials" />
                  </ListItemButton>
                </ListItem>
                <ListItem disablePadding>
                  <ListItemButton>
                    <ListItemIcon>
                      <Security />
                    </ListItemIcon>
                    <ListItemText primary="Security Settings" secondary="Configure API security and rate limits" />
                  </ListItemButton>
                </ListItem>
                <ListItem disablePadding>
                  <ListItemButton>
                    <ListItemIcon>
                      <Code />
                    </ListItemIcon>
                    <ListItemText primary="API Documentation" secondary="View API reference and examples" />
                  </ListItemButton>
                </ListItem>
              </List>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Integration Alerts */}
      <Grid container spacing={spacing} sx={{ mt: spacing * 2, width: '100%', overflowX: 'hidden' }}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Alert severity="info">
            <AlertTitle>Rate Limiting</AlertTitle>
            API calls are rate-limited to 1000 requests per minute per API key.
            <Box sx={{ mt: 1 }}>
              <Button variant="outlined" size="small">
                View Limits
              </Button>
            </Box>
          </Alert>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Alert severity="success">
            <AlertTitle>Webhook Security</AlertTitle>
            All webhooks are signed with HMAC-SHA256 for security verification.
            <Box sx={{ mt: 1 }}>
              <Button variant="outlined" size="small">
                Security Docs
              </Button>
            </Box>
          </Alert>
        </Grid>
      </Grid>

      {/* Add Integration Dialog */}
      <Dialog 
        open={showAddIntegrationDialog} 
        onClose={() => setShowAddIntegrationDialog(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>Add API Integration</DialogTitle>
        <DialogContent>
          <Grid container spacing={spacing} sx={{ mt: 1 }}>
            <Grid size={{ xs: 12, md: 6 }}>
              <FormControl fullWidth sx={{ mb: spacing * 2 }}>
                <InputLabel>Integration Type</InputLabel>
                <Select
                  value={selectedType}
                  label="Integration Type"
                  onChange={(e) => setSelectedType(e.target.value)}
                >
                  <MenuItem value="webhook">Webhook</MenuItem>
                  <MenuItem value="api">API Integration</MenuItem>
                  <MenuItem value="custom">Custom Integration</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                label="Integration Name"
                placeholder="Enter integration name"
                sx={{ mb: spacing * 2 }}
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <TextField
                fullWidth
                label="Endpoint URL"
                placeholder="https://api.example.com/endpoint"
                sx={{ mb: spacing * 2 }}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <FormControl fullWidth sx={{ mb: spacing * 2 }}>
                <InputLabel>HTTP Method</InputLabel>
                <Select defaultValue="POST" label="HTTP Method">
                  <MenuItem value="GET">GET</MenuItem>
                  <MenuItem value="POST">POST</MenuItem>
                  <MenuItem value="PUT">PUT</MenuItem>
                  <MenuItem value="DELETE">DELETE</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                label="API Key (if required)"
                placeholder="Enter API key"
                sx={{ mb: spacing * 2 }}
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <FormControlLabel
                control={<Switch defaultChecked />}
                label="Enable real-time sync"
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <FormControlLabel
                control={<Switch defaultChecked />}
                label="Retry on failure"
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowAddIntegrationDialog(false)}>Cancel</Button>
          <Button variant="contained" onClick={() => setShowAddIntegrationDialog(false)}>
            Create Integration
          </Button>
        </DialogActions>
      </Dialog>

      {/* Add API Key Dialog */}
      <Dialog 
        open={showAddKeyDialog} 
        onClose={() => setShowAddKeyDialog(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Create API Key</DialogTitle>
        <DialogContent>
          <Grid container spacing={spacing} sx={{ mt: 1 }}>
            <Grid size={{ xs: 12 }}>
              <TextField
                fullWidth
                label="API Key Name"
                placeholder="e.g., Production API Key"
                sx={{ mb: spacing * 2 }}
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <FormControlLabel
                control={<Switch defaultChecked />}
                label="Read permissions"
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <FormControlLabel
                control={<Switch defaultChecked />}
                label="Write permissions"
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <FormControlLabel
                control={<Switch />}
                label="Webhook permissions"
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <FormControlLabel
                control={<Switch />}
                label="Admin permissions"
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowAddKeyDialog(false)}>Cancel</Button>
          <Button variant="contained" onClick={() => setShowAddKeyDialog(false)}>
            Create API Key
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
} 