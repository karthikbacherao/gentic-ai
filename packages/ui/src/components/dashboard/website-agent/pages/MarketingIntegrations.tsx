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
} from '@mui/material';
import {
  SettingsSuggest,
  Add,
  Settings,
  Sync,
  CheckCircle,
  Error,
  Warning,
  TrendingUp,
  Email,
  Campaign,
  Analytics,
  People,
  Schedule,
} from '@mui/icons-material';
import { DataGrid, GridColDef } from '@mui/x-data-grid';
import { LineChart, BarChart } from '@mui/x-charts';

interface MarketingIntegrationsProps {
  variant?: 'standard' | 'compact' | 'dense';
}

interface MarketingIntegration {
  id: string;
  name: string;
  status: 'connected' | 'disconnected' | 'error' | 'pending';
  lastSync: string;
  subscribers: number;
  campaigns: number;
  openRate: number;
  clickRate: number;
  dataTransferred: number;
  apiCalls: number;
  icon: React.ReactNode;
  color: string;
  features: string[];
}

const marketingIntegrations: MarketingIntegration[] = [
  {
    id: 'mailchimp',
    name: 'Mailchimp',
    status: 'connected',
    lastSync: '3 minutes ago',
    subscribers: 12500,
    campaigns: 45,
    openRate: 24.5,
    clickRate: 3.2,
    dataTransferred: 890,
    apiCalls: 32,
    icon: <Email />,
    color: 'primary.main',
    features: ['Email Campaigns', 'Subscriber Management', 'Automation', 'Analytics'],
  },
  {
    id: 'hubspot',
    name: 'HubSpot Marketing',
    status: 'connected',
    lastSync: '5 minutes ago',
    subscribers: 8900,
    campaigns: 32,
    openRate: 28.1,
    clickRate: 4.1,
    dataTransferred: 650,
    apiCalls: 28,
    icon: <Campaign />,
    color: 'secondary.main',
    features: ['Marketing Automation', 'Lead Nurturing', 'Email Marketing', 'Analytics'],
  },
  {
    id: 'convertkit',
    name: 'ConvertKit',
    status: 'connected',
    lastSync: '1 hour ago',
    subscribers: 5600,
    campaigns: 18,
    openRate: 31.2,
    clickRate: 5.8,
    dataTransferred: 320,
    apiCalls: 15,
    icon: <Email />,
    color: 'success.main',
    features: ['Email Marketing', 'Automation', 'Landing Pages', 'Forms'],
  },
  {
    id: 'activecampaign',
    name: 'ActiveCampaign',
    status: 'disconnected',
    lastSync: 'Never',
    subscribers: 0,
    campaigns: 0,
    openRate: 0,
    clickRate: 0,
    dataTransferred: 0,
    apiCalls: 0,
    icon: <Campaign />,
    color: 'warning.main',
    features: ['Marketing Automation', 'Email Marketing', 'CRM', 'Sales Automation'],
  },
  {
    id: 'klaviyo',
    name: 'Klaviyo',
    status: 'error',
    lastSync: '2 hours ago',
    subscribers: 0,
    campaigns: 0,
    openRate: 0,
    clickRate: 0,
    dataTransferred: 0,
    apiCalls: 0,
    icon: <Email />,
    color: 'error.main',
    features: ['Email Marketing', 'SMS Marketing', 'Automation', 'Analytics'],
  },
];

const availableMarketingPlatforms = [
  {
    name: 'Mailchimp',
    description: 'All-in-one marketing platform',
    icon: <Email />,
    color: 'primary.main',
    features: ['Email Campaigns', 'Subscriber Management', 'Automation', 'Analytics', 'Landing Pages'],
    setupTime: '3 minutes',
  },
  {
    name: 'HubSpot Marketing',
    description: 'Marketing automation and CRM',
    icon: <Campaign />,
    color: 'secondary.main',
    features: ['Marketing Automation', 'Lead Nurturing', 'Email Marketing', 'Analytics', 'Social Media'],
    setupTime: '5 minutes',
  },
  {
    name: 'ConvertKit',
    description: 'Email marketing for creators',
    icon: <Email />,
    color: 'success.main',
    features: ['Email Marketing', 'Automation', 'Landing Pages', 'Forms', 'Subscriber Management'],
    setupTime: '4 minutes',
  },
  {
    name: 'ActiveCampaign',
    description: 'Marketing automation platform',
    icon: <Campaign />,
    color: 'warning.main',
    features: ['Marketing Automation', 'Email Marketing', 'CRM', 'Sales Automation', 'Analytics'],
    setupTime: '6 minutes',
  },
  {
    name: 'Klaviyo',
    description: 'E-commerce marketing platform',
    icon: <Email />,
    color: 'error.main',
    features: ['Email Marketing', 'SMS Marketing', 'Automation', 'Analytics', 'Personalization'],
    setupTime: '4 minutes',
  },
];

const campaignData = [
  { date: '2024-01-01', subscribers: 12000, campaigns: 42, openRate: 24.2, clickRate: 3.1 },
  { date: '2024-01-02', subscribers: 12100, campaigns: 43, openRate: 24.8, clickRate: 3.3 },
  { date: '2024-01-03', subscribers: 12200, campaigns: 44, openRate: 25.1, clickRate: 3.4 },
  { date: '2024-01-04', subscribers: 12300, campaigns: 45, openRate: 25.5, clickRate: 3.6 },
  { date: '2024-01-05', subscribers: 12400, campaigns: 46, openRate: 26.0, clickRate: 3.8 },
  { date: '2024-01-06', subscribers: 12500, campaigns: 47, openRate: 26.5, clickRate: 4.0 },
  { date: '2024-01-07', subscribers: 12600, campaigns: 48, openRate: 27.0, clickRate: 4.2 },
];

const columns: GridColDef[] = [
  {
    field: 'name',
    headerName: 'Platform',
    width: 200,
    renderCell: (params) => (
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Avatar sx={{ width: 32, height: 32, bgcolor: params.row.color }}>
          {params.row.icon}
        </Avatar>
        <Typography variant="subtitle2">{params.value}</Typography>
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
    field: 'subscribers',
    headerName: 'Subscribers',
    width: 120,
    renderCell: (params) => (
      <Typography variant="body2">
        {params.value.toLocaleString()}
      </Typography>
    ),
  },
  {
    field: 'campaigns',
    headerName: 'Campaigns',
    width: 120,
    renderCell: (params) => (
      <Typography variant="body2">
        {params.value.toLocaleString()}
      </Typography>
    ),
  },
  {
    field: 'openRate',
    headerName: 'Open Rate',
    width: 120,
    renderCell: (params) => (
      <Typography variant="body2">
        {params.value}%
      </Typography>
    ),
  },
  {
    field: 'clickRate',
    headerName: 'Click Rate',
    width: 120,
    renderCell: (params) => (
      <Typography variant="body2">
        {params.value}%
      </Typography>
    ),
  },
  {
    field: 'lastSync',
    headerName: 'Last Sync',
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

export default function MarketingIntegrations({ variant = 'standard' }: MarketingIntegrationsProps) {
  const spacing = variant === 'compact' ? 2 : variant === 'dense' ? 1 : 3;
  const [showAddDialog, setShowAddDialog] = React.useState(false);
  const [selectedPlatform, setSelectedPlatform] = React.useState<string>('');

  const totalSubscribers = marketingIntegrations.reduce((sum, i) => sum + i.subscribers, 0);
  const totalCampaigns = marketingIntegrations.reduce((sum, i) => sum + i.campaigns, 0);
  const avgOpenRate = marketingIntegrations.filter(i => i.status === 'connected').reduce((sum, i) => sum + i.openRate, 0) / marketingIntegrations.filter(i => i.status === 'connected').length;
  const avgClickRate = marketingIntegrations.filter(i => i.status === 'connected').reduce((sum, i) => sum + i.clickRate, 0) / marketingIntegrations.filter(i => i.status === 'connected').length;
  const connectedIntegrations = marketingIntegrations.filter(i => i.status === 'connected').length;

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' }, mx: 'auto', overflowX: 'hidden', p: spacing }}>
      <Typography variant="h4" gutterBottom sx={{ mb: spacing * 2 }}>
        Marketing Integrations
      </Typography>

      <Typography variant="body1" color="text.secondary" sx={{ mb: spacing * 3 }}>
        Connect your AI agents with marketing automation platforms to enhance lead generation and customer engagement.
      </Typography>

      {/* Marketing Stats */}
      <Grid container spacing={spacing} sx={{ width: '100%', overflowX: 'hidden', mb: spacing * 3 }}>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="h4" gutterBottom>
                    {connectedIntegrations}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Connected Platforms
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: 'primary.main' }}>
                  <SettingsSuggest />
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
                    {totalSubscribers.toLocaleString()}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Total Subscribers
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: 'success.main' }}>
                  <People />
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
                    {totalCampaigns.toLocaleString()}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Active Campaigns
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: 'info.main' }}>
                  <Campaign />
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
                    {avgOpenRate.toFixed(1)}%
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Avg Open Rate
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: 'warning.main' }}>
                  <Analytics />
                </Avatar>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Grid container spacing={spacing} sx={{ width: '100%', overflowX: 'hidden' }}>
        {/* Available Marketing Platforms */}
        <Grid size={{ xs: 12, lg: 4 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: spacing * 2 }}>
                <Typography variant="h6">
                  Available Platforms
                </Typography>
                <Button
                  variant="contained"
                  startIcon={<Add />}
                  onClick={() => setShowAddDialog(true)}
                >
                  Add Platform
                </Button>
              </Box>
              <List>
                {availableMarketingPlatforms.map((platform, index) => (
                  <React.Fragment key={platform.name}>
                    <ListItem disablePadding>
                      <ListItemButton>
                        <ListItemIcon>
                          <Avatar sx={{ bgcolor: platform.color }}>
                            {platform.icon}
                          </Avatar>
                        </ListItemIcon>
                        <ListItemText
                          primary={platform.name}
                          secondary={
                            <Box>
                              <Typography variant="body2" sx={{ mb: 1 }}>
                                {platform.description}
                              </Typography>
                              <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                                {platform.features.slice(0, 3).map((feature, idx) => (
                                  <Chip key={idx} label={feature} size="small" variant="outlined" />
                                ))}
                              </Box>
                              <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                                Setup time: {platform.setupTime}
                              </Typography>
                            </Box>
                          }
                        />
                      </ListItemButton>
                    </ListItem>
                    {index < availableMarketingPlatforms.length - 1 && <Divider />}
                  </React.Fragment>
                ))}
              </List>
            </CardContent>
          </Card>

          {/* Performance Metrics */}
          <Card sx={{ mt: spacing * 2 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ mb: spacing * 2 }}>
                Performance Metrics
              </Typography>
              <Box sx={{ mb: spacing * 2 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                  <Typography variant="body2">Open Rate</Typography>
                  <Typography variant="body2">{avgOpenRate.toFixed(1)}%</Typography>
                </Box>
                <LinearProgress 
                  variant="determinate" 
                  value={avgOpenRate}
                  sx={{ height: 8, borderRadius: 4 }}
                />
              </Box>
              <Box sx={{ mb: spacing * 2 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                  <Typography variant="body2">Click Rate</Typography>
                  <Typography variant="body2">{avgClickRate.toFixed(1)}%</Typography>
                </Box>
                <LinearProgress 
                  variant="determinate" 
                  value={avgClickRate * 10}
                  sx={{ height: 8, borderRadius: 4 }}
                />
              </Box>
              <Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                  <Typography variant="body2">Engagement Score</Typography>
                  <Typography variant="body2">{(avgOpenRate + avgClickRate).toFixed(1)}%</Typography>
                </Box>
                <LinearProgress 
                  variant="determinate" 
                  value={(avgOpenRate + avgClickRate) / 2}
                  sx={{ height: 8, borderRadius: 4 }}
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Marketing Integrations Data Grid */}
        <Grid size={{ xs: 12, lg: 8 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: spacing * 2 }}>
                <Typography variant="h6">
                  Connected Marketing Platforms
                </Typography>
                <Button variant="outlined" startIcon={<Sync />}>
                  Sync All
                </Button>
              </Box>
              <DataGrid
                rows={marketingIntegrations}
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

          {/* Campaign Performance Chart */}
          <Card sx={{ mt: spacing * 2 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ mb: spacing * 2 }}>
                Campaign Performance
              </Typography>
              <LineChart
                dataset={campaignData}
                xAxis={[{ dataKey: 'date', scaleType: 'time' }]}
                series={[
                  { dataKey: 'subscribers', label: 'Subscribers', color: 'primary.main' },
                  { dataKey: 'campaigns', label: 'Campaigns', color: 'secondary.main' },
                  { dataKey: 'openRate', label: 'Open Rate (%)', color: 'success.main' },
                  { dataKey: 'clickRate', label: 'Click Rate (%)', color: 'warning.main' },
                ]}
                height={300}
              />
            </CardContent>
          </Card>

          {/* Integration Alerts */}
          <Grid container spacing={spacing} sx={{ mt: spacing * 2, width: '100%', overflowX: 'hidden' }}>
            <Grid size={{ xs: 12, md: 6 }}>
              <Alert severity="info">
                <AlertTitle>Automated Campaigns</AlertTitle>
                AI agents can trigger automated email campaigns based on user interactions and lead scoring.
                <Box sx={{ mt: 1 }}>
                  <Button variant="outlined" size="small">
                    Configure Triggers
                  </Button>
                </Box>
              </Alert>
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Alert severity="success">
                <AlertTitle>Lead Nurturing</AlertTitle>
                Automatically nurture leads through personalized email sequences and content recommendations.
                <Box sx={{ mt: 1 }}>
                  <Button variant="outlined" size="small">
                    Setup Sequences
                  </Button>
                </Box>
              </Alert>
            </Grid>
          </Grid>
        </Grid>
      </Grid>

      {/* Add Platform Dialog */}
      <Dialog 
        open={showAddDialog} 
        onClose={() => setShowAddDialog(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>Connect Marketing Platform</DialogTitle>
        <DialogContent>
          <Grid container spacing={spacing} sx={{ mt: 1 }}>
            <Grid size={{ xs: 12, md: 6 }}>
              <FormControl fullWidth sx={{ mb: spacing * 2 }}>
                <InputLabel>Select Platform</InputLabel>
                <Select
                  value={selectedPlatform}
                  label="Select Platform"
                  onChange={(e) => setSelectedPlatform(e.target.value)}
                >
                  {availableMarketingPlatforms.map((platform) => (
                    <MenuItem key={platform.name} value={platform.name}>
                      {platform.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                label="API Key"
                placeholder="Enter your platform API key"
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
                label="Sync subscribers"
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <FormControlLabel
                control={<Switch defaultChecked />}
                label="Sync campaigns"
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <FormControlLabel
                control={<Switch defaultChecked />}
                label="Sync analytics"
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowAddDialog(false)}>Cancel</Button>
          <Button variant="contained" onClick={() => setShowAddDialog(false)}>
            Connect Platform
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
} 