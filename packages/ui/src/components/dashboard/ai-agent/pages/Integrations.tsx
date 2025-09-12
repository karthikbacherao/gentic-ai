// @ts-nocheck
"use client";

import React from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  ListItemButton,
  Avatar,
  Chip,
  Button,
  Alert,
  AlertTitle,
  Divider,
  LinearProgress,
} from '@mui/material';
import {
  IntegrationInstructions,
  People,
  SettingsSuggest,
  ReceiptLong,
  Api,
  CheckCircle,
  Error,
  Warning,
  Sync,
  Add,
  Settings,
  TrendingUp,
  Security,
} from '@mui/icons-material';
import { DataGrid, GridColDef } from '@mui/x-data-grid';
import { LineChart } from '@mui/x-charts';

interface IntegrationsProps {
  variant?: 'standard' | 'compact' | 'dense';
}

interface Integration {
  id: string;
  name: string;
  category: string;
  status: 'connected' | 'disconnected' | 'error' | 'pending';
  lastSync: string;
  syncStatus: 'success' | 'error' | 'pending';
  dataTransferred: number;
  apiCalls: number;
  icon: React.ReactNode;
  color: string;
}

const integrations: Integration[] = [
  {
    id: 'salesforce',
    name: 'Salesforce',
    category: 'CRM',
    status: 'connected',
    lastSync: '2 minutes ago',
    syncStatus: 'success',
    dataTransferred: 1250,
    apiCalls: 45,
    icon: <People />,
    color: 'primary.main',
  },
  {
    id: 'hubspot',
    name: 'HubSpot',
    category: 'Marketing',
    status: 'connected',
    lastSync: '5 minutes ago',
    syncStatus: 'success',
    dataTransferred: 890,
    apiCalls: 32,
    icon: <SettingsSuggest />,
    color: 'secondary.main',
  },
  {
    id: 'zendesk',
    name: 'Zendesk',
    category: 'Ticketing',
    status: 'connected',
    lastSync: '1 hour ago',
    syncStatus: 'success',
    dataTransferred: 450,
    apiCalls: 18,
    icon: <ReceiptLong />,
    color: 'success.main',
  },
  {
    id: 'mailchimp',
    name: 'Mailchimp',
    category: 'Marketing',
    status: 'disconnected',
    lastSync: 'Never',
    syncStatus: 'pending',
    dataTransferred: 0,
    apiCalls: 0,
    icon: <SettingsSuggest />,
    color: 'warning.main',
  },
  {
    id: 'pipedrive',
    name: 'Pipedrive',
    category: 'CRM',
    status: 'error',
    lastSync: '2 hours ago',
    syncStatus: 'error',
    dataTransferred: 0,
    apiCalls: 0,
    icon: <People />,
    color: 'error.main',
  },
  {
    id: 'slack',
    name: 'Slack',
    category: 'Communication',
    status: 'connected',
    lastSync: '30 minutes ago',
    syncStatus: 'success',
    dataTransferred: 320,
    apiCalls: 12,
    icon: <Api />,
    color: 'info.main',
  },
];

const integrationCategories = [
  {
    name: 'CRM Integrations',
    icon: <People />,
    count: 8,
    connected: 6,
    color: 'primary.main',
    description: 'Connect with customer relationship management systems',
  },
  {
    name: 'Marketing Automation',
    icon: <SettingsSuggest />,
    count: 12,
    connected: 9,
    color: 'secondary.main',
    description: 'Integrate with marketing and automation platforms',
  },
  {
    name: 'Ticketing Systems',
    icon: <ReceiptLong />,
    count: 6,
    connected: 4,
    color: 'success.main',
    description: 'Connect with customer support and ticketing systems',
  },
  {
    name: 'API Management',
    icon: <Api />,
    count: 15,
    connected: 12,
    color: 'warning.main',
    description: 'Manage custom API integrations and webhooks',
  },
];

const syncData = [
  { date: '2024-01-01', dataTransferred: 1200, apiCalls: 45 },
  { date: '2024-01-02', dataTransferred: 1350, apiCalls: 52 },
  { date: '2024-01-03', dataTransferred: 1100, apiCalls: 38 },
  { date: '2024-01-04', dataTransferred: 1600, apiCalls: 65 },
  { date: '2024-01-05', dataTransferred: 1400, apiCalls: 48 },
  { date: '2024-01-06', dataTransferred: 1800, apiCalls: 72 },
  { date: '2024-01-07', dataTransferred: 1700, apiCalls: 58 },
];

const columns: GridColDef[] = [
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
            {params.row.category}
          </Typography>
        </Box>
      </Box>
    ),
  },
  {
    field: 'status',
    headerName: 'Status',
    width: 150,
    renderCell: (params) => {
      const getStatusColor = (status: string) => {
        switch (status) {
          case 'connected': return 'success';
          case 'disconnected': return 'warning';
          case 'error': return 'error';
          case 'pending': return 'info';
          default: return 'default';
        }
      };
      const getStatusIcon = (status: string) => {
        switch (status) {
          case 'connected': return <CheckCircle />;
          case 'disconnected': return <Warning />;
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
    field: 'lastSync',
    headerName: 'Last Sync',
    width: 150,
  },
  {
    field: 'dataTransferred',
    headerName: 'Data Transferred',
    width: 150,
    renderCell: (params) => (
      <Typography variant="body2">
        {params.value.toLocaleString()} KB
      </Typography>
    ),
  },
  {
    field: 'apiCalls',
    headerName: 'API Calls',
    width: 120,
    renderCell: (params) => (
      <Typography variant="body2">
        {params.value.toLocaleString()}
      </Typography>
    ),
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

export default function Integrations({ variant = 'standard' }: IntegrationsProps) {
  const spacing = variant === 'compact' ? 2 : variant === 'dense' ? 1 : 3;

  const totalIntegrations = integrations.length;
  const connectedIntegrations = integrations.filter(i => i.status === 'connected').length;
  const errorIntegrations = integrations.filter(i => i.status === 'error').length;

  const totalDataTransferred = integrations.reduce((sum, i) => sum + i.dataTransferred, 0);
  const totalApiCalls = integrations.reduce((sum, i) => sum + i.apiCalls, 0);

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' }, mx: 'auto', overflowX: 'hidden', p: spacing }}>
      <Typography variant="h4" gutterBottom sx={{ mb: spacing * 2 }}>
        Integrations
      </Typography>

      <Typography variant="body1" color="text.secondary" sx={{ mb: spacing * 3 }}>
        Connect your AI agents with your existing business tools and systems.
      </Typography>

      {/* Integration Stats */}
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
                  <IntegrationInstructions />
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
                    {connectedIntegrations}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Connected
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
                    {totalDataTransferred.toLocaleString()}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    KB Transferred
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
                    {totalApiCalls.toLocaleString()}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    API Calls
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: 'warning.main' }}>
                  <Api />
                </Avatar>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Grid container spacing={spacing} sx={{ width: '100%', overflowX: 'hidden' }}>
        {/* Integration Categories */}
        <Grid size={{ xs: 12, lg: 4 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ mb: spacing * 2 }}>
                Integration Categories
              </Typography>
              <List>
                {integrationCategories.map((category) => (
                  <ListItem key={category.name} disablePadding>
                    <ListItemButton>
                      <ListItemIcon>
                        <Box sx={{ color: category.color }}>
                          {category.icon}
                        </Box>
                      </ListItemIcon>
                      <ListItemText 
                        primary={category.name}
                        secondary={category.description}
                      />
                      <Box sx={{ textAlign: 'right' }}>
                        <Typography variant="subtitle2">
                          {category.connected}/{category.count}
                        </Typography>
                        <LinearProgress 
                          variant="determinate" 
                          value={(category.connected / category.count) * 100}
                          sx={{ width: 60, mt: 0.5 }}
                        />
                      </Box>
                    </ListItemButton>
                  </ListItem>
                ))}
              </List>
              <Button
                variant="contained"
                startIcon={<Add />}
                fullWidth
                sx={{ mt: spacing * 2 }}
              >
                Add New Integration
              </Button>
            </CardContent>
          </Card>

          {/* Sync Performance Chart */}
          <Card sx={{ mt: spacing * 2 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ mb: spacing * 2 }}>
                Sync Performance
              </Typography>
              <LineChart
                dataset={syncData}
                xAxis={[{ dataKey: 'date', scaleType: 'time' }]}
                series={[
                  { dataKey: 'dataTransferred', label: 'Data Transferred (KB)', color: 'primary.main' },
                  { dataKey: 'apiCalls', label: 'API Calls', color: 'secondary.main' },
                ]}
                height={200}
              />
            </CardContent>
          </Card>
        </Grid>

        {/* Integrations Data Grid */}
        <Grid size={{ xs: 12, lg: 8 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: spacing * 2 }}>
                <Typography variant="h6">
                  Active Integrations
                </Typography>
                <Button variant="outlined" startIcon={<Add />}>
                  Connect Integration
                </Button>
              </Box>
              <DataGrid
                rows={integrations}
                columns={columns}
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

          {/* Integration Alerts */}
          <Grid container spacing={spacing} sx={{ mt: spacing * 2, width: '100%', overflowX: 'hidden' }}>
            {errorIntegrations > 0 && (
              <Grid size={{ xs: 12 }}>
                <Alert severity="error">
                  <AlertTitle>Integration Errors</AlertTitle>
                  {errorIntegrations} integration(s) have errors. Please check the connection settings.
                  <Box sx={{ mt: 1 }}>
                    <Button variant="outlined" size="small">
                      View Details
                    </Button>
                  </Box>
                </Alert>
              </Grid>
            )}
            <Grid size={{ xs: 12, md: 6 }}>
              <Alert severity="info">
                <AlertTitle>Security & Compliance</AlertTitle>
                All integrations use OAuth 2.0 and are encrypted in transit and at rest.
                <Box sx={{ mt: 1 }}>
                  <Button variant="outlined" size="small">
                    Security Settings
                  </Button>
                </Box>
              </Alert>
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Alert severity="success">
                <AlertTitle>Real-time Sync</AlertTitle>
                Connected integrations sync automatically every 5 minutes to keep data current.
                <Box sx={{ mt: 1 }}>
                  <Button variant="outlined" size="small">
                    Sync Settings
                  </Button>
                </Box>
              </Alert>
            </Grid>
          </Grid>
        </Grid>
      </Grid>
    </Box>
  );
} 