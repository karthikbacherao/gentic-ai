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
  People,
  Add,
  Settings,
  Sync,
  CheckCircle,
  Error,
  Warning,
  Cloud,
  Security,
  TrendingUp,
  Business,
  AccountCircle,
  VpnKey,
  Link,
} from '@mui/icons-material';
import { DataGrid, GridColDef } from '@mui/x-data-grid';
import { LineChart, PieChart } from '@mui/x-charts';

interface CrmIntegrationsProps {
  variant?: 'standard' | 'compact' | 'dense';
}

interface CrmIntegration {
  id: string;
  name: string;
  status: 'connected' | 'disconnected' | 'error' | 'pending';
  lastSync: string;
  contacts: number;
  leads: number;
  opportunities: number;
  dataTransferred: number;
  apiCalls: number;
  icon: React.ReactNode;
  color: string;
  features: string[];
}

const crmIntegrations: CrmIntegration[] = [
  {
    id: 'salesforce',
    name: 'Salesforce',
    status: 'connected',
    lastSync: '2 minutes ago',
    contacts: 1250,
    leads: 450,
    opportunities: 89,
    dataTransferred: 1250,
    apiCalls: 45,
    icon: <Business />,
    color: 'primary.main',
    features: ['Contact Sync', 'Lead Management', 'Opportunity Tracking', 'Custom Fields'],
  },
  {
    id: 'hubspot',
    name: 'HubSpot',
    status: 'connected',
    lastSync: '5 minutes ago',
    contacts: 890,
    leads: 320,
    opportunities: 67,
    dataTransferred: 890,
    apiCalls: 32,
    icon: <Business />,
    color: 'secondary.main',
    features: ['Contact Sync', 'Lead Scoring', 'Deal Pipeline', 'Email Integration'],
  },
  {
    id: 'pipedrive',
    name: 'Pipedrive',
    status: 'error',
    lastSync: '2 hours ago',
    contacts: 0,
    leads: 0,
    opportunities: 0,
    dataTransferred: 0,
    apiCalls: 0,
    icon: <Business />,
    color: 'error.main',
    features: ['Deal Management', 'Pipeline Tracking', 'Activity Logging'],
  },
  {
    id: 'zoho',
    name: 'Zoho CRM',
    status: 'disconnected',
    lastSync: 'Never',
    contacts: 0,
    leads: 0,
    opportunities: 0,
    dataTransferred: 0,
    apiCalls: 0,
    icon: <Business />,
    color: 'warning.main',
    features: ['Contact Management', 'Lead Tracking', 'Sales Automation'],
  },
  {
    id: 'freshsales',
    name: 'Freshsales',
    status: 'connected',
    lastSync: '1 hour ago',
    contacts: 650,
    leads: 180,
    opportunities: 34,
    dataTransferred: 450,
    apiCalls: 18,
    icon: <Business />,
    color: 'success.main',
    features: ['Contact Sync', 'Lead Management', 'Deal Tracking'],
  },
];

const availableCrmSystems = [
  {
    name: 'Salesforce',
    description: 'World\'s #1 CRM platform',
    icon: <Business />,
    color: 'primary.main',
    features: ['Contact Sync', 'Lead Management', 'Opportunity Tracking', 'Custom Fields', 'Reports'],
    setupTime: '5 minutes',
  },
  {
    name: 'HubSpot',
    description: 'All-in-one inbound marketing and CRM',
    icon: <Business />,
    color: 'secondary.main',
    features: ['Contact Sync', 'Lead Scoring', 'Deal Pipeline', 'Email Integration', 'Marketing Automation'],
    setupTime: '3 minutes',
  },
  {
    name: 'Pipedrive',
    description: 'Sales CRM and pipeline management',
    icon: <Business />,
    color: 'error.main',
    features: ['Deal Management', 'Pipeline Tracking', 'Activity Logging', 'Email Integration'],
    setupTime: '4 minutes',
  },
  {
    name: 'Zoho CRM',
    description: 'Cloud-based CRM solution',
    icon: <Business />,
    color: 'warning.main',
    features: ['Contact Management', 'Lead Tracking', 'Sales Automation', 'Workflow Rules'],
    setupTime: '6 minutes',
  },
  {
    name: 'Freshsales',
    description: 'Modern CRM for high-velocity sales',
    icon: <Business />,
    color: 'success.main',
    features: ['Contact Sync', 'Lead Management', 'Deal Tracking', 'AI-powered Insights'],
    setupTime: '4 minutes',
  },
];

const syncData = [
  { date: '2024-01-01', contacts: 1200, leads: 450, opportunities: 85 },
  { date: '2024-01-02', contacts: 1250, leads: 460, opportunities: 87 },
  { date: '2024-01-03', contacts: 1230, leads: 455, opportunities: 86 },
  { date: '2024-01-04', contacts: 1280, leads: 470, opportunities: 89 },
  { date: '2024-01-05', contacts: 1260, leads: 465, opportunities: 88 },
  { date: '2024-01-06', contacts: 1300, leads: 480, opportunities: 92 },
  { date: '2024-01-07', contacts: 1320, leads: 485, opportunities: 94 },
];

const columns: GridColDef[] = [
  {
    field: 'name',
    headerName: 'CRM System',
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
    field: 'contacts',
    headerName: 'Contacts',
    width: 120,
    renderCell: (params) => (
      <Typography variant="body2">
        {params.value.toLocaleString()}
      </Typography>
    ),
  },
  {
    field: 'leads',
    headerName: 'Leads',
    width: 120,
    renderCell: (params) => (
      <Typography variant="body2">
        {params.value.toLocaleString()}
      </Typography>
    ),
  },
  {
    field: 'opportunities',
    headerName: 'Opportunities',
    width: 140,
    renderCell: (params) => (
      <Typography variant="body2">
        {params.value.toLocaleString()}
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

export default function CrmIntegrations({ variant = 'standard' }: CrmIntegrationsProps) {
  const spacing = variant === 'compact' ? 2 : variant === 'dense' ? 1 : 3;
  const [showAddDialog, setShowAddDialog] = React.useState(false);
  const [selectedCrm, setSelectedCrm] = React.useState<string>('');

  const totalContacts = crmIntegrations.reduce((sum, i) => sum + i.contacts, 0);
  const totalLeads = crmIntegrations.reduce((sum, i) => sum + i.leads, 0);
  const totalOpportunities = crmIntegrations.reduce((sum, i) => sum + i.opportunities, 0);
  const connectedIntegrations = crmIntegrations.filter(i => i.status === 'connected').length;

  const pieChartData = [
    { id: 0, value: totalContacts, label: 'Contacts', color: 'primary.main' },
    { id: 1, value: totalLeads, label: 'Leads', color: 'secondary.main' },
    { id: 2, value: totalOpportunities, label: 'Opportunities', color: 'success.main' },
  ];

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' }, mx: 'auto', overflowX: 'hidden', p: spacing }}>
      <Typography variant="h4" gutterBottom sx={{ mb: spacing * 2 }}>
        CRM Integrations
      </Typography>

      <Typography variant="body1" color="text.secondary" sx={{ mb: spacing * 3 }}>
        Connect your AI agents with popular CRM systems to sync contacts, leads, and opportunities.
      </Typography>

      {/* CRM Stats */}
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
                    Connected CRMs
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: 'primary.main' }}>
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
                    {totalContacts.toLocaleString()}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Total Contacts
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: 'success.main' }}>
                  <AccountCircle />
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
                    {totalLeads.toLocaleString()}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Total Leads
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
                    {totalOpportunities.toLocaleString()}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Opportunities
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: 'warning.main' }}>
                  <Business />
                </Avatar>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Grid container spacing={spacing} sx={{ width: '100%', overflowX: 'hidden' }}>
        {/* Available CRM Systems */}
        <Grid size={{ xs: 12, lg: 4 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: spacing * 2 }}>
                <Typography variant="h6">
                  Available CRM Systems
                </Typography>
                <Button
                  variant="contained"
                  startIcon={<Add />}
                  onClick={() => setShowAddDialog(true)}
                >
                  Add CRM
                </Button>
              </Box>
              <List>
                {availableCrmSystems.map((crm, index) => (
                  <React.Fragment key={crm.name}>
                    <ListItem disablePadding>
                      <ListItemButton>
                        <ListItemIcon>
                          <Avatar sx={{ bgcolor: crm.color }}>
                            {crm.icon}
                          </Avatar>
                        </ListItemIcon>
                        <ListItemText
                          primary={crm.name}
                          secondary={
                            <Box>
                              <Typography variant="body2" sx={{ mb: 1 }}>
                                {crm.description}
                              </Typography>
                              <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                                {crm.features.slice(0, 3).map((feature, idx) => (
                                  <Chip key={idx} label={feature} size="small" variant="outlined" />
                                ))}
                              </Box>
                              <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                                Setup time: {crm.setupTime}
                              </Typography>
                            </Box>
                          }
                        />
                      </ListItemButton>
                    </ListItem>
                    {index < availableCrmSystems.length - 1 && <Divider />}
                  </React.Fragment>
                ))}
              </List>
            </CardContent>
          </Card>

          {/* Data Distribution Chart */}
          <Card sx={{ mt: spacing * 2 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ mb: spacing * 2 }}>
                Data Distribution
              </Typography>
              <PieChart
                series={[
                  {
                    data: pieChartData,
                    highlightScope: { faded: 'global', highlighted: 'item' },
                    faded: { innerRadius: 30, additionalRadius: -30, color: 'gray' },
                  },
                ]}
                height={200}
              />
            </CardContent>
          </Card>
        </Grid>

        {/* CRM Integrations Data Grid */}
        <Grid size={{ xs: 12, lg: 8 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: spacing * 2 }}>
                <Typography variant="h6">
                  Connected CRM Systems
                </Typography>
                <Button variant="outlined" startIcon={<Sync />}>
                  Sync All
                </Button>
              </Box>
              <DataGrid
                rows={crmIntegrations}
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
                  { dataKey: 'contacts', label: 'Contacts', color: 'primary.main' },
                  { dataKey: 'leads', label: 'Leads', color: 'secondary.main' },
                  { dataKey: 'opportunities', label: 'Opportunities', color: 'success.main' },
                ]}
                height={300}
              />
            </CardContent>
          </Card>

          {/* Integration Alerts */}
          <Grid container spacing={spacing} sx={{ mt: spacing * 2, width: '100%', overflowX: 'hidden' }}>
            <Grid size={{ xs: 12, md: 6 }}>
              <Alert severity="info">
                <AlertTitle>Real-time Sync</AlertTitle>
                CRM data syncs automatically every 5 minutes to keep your AI agents up-to-date.
                <Box sx={{ mt: 1 }}>
                  <Button variant="outlined" size="small">
                    Sync Settings
                  </Button>
                </Box>
              </Alert>
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Alert severity="success">
                <AlertTitle>Lead Qualification</AlertTitle>
                AI agents can automatically qualify leads and update CRM records in real-time.
                <Box sx={{ mt: 1 }}>
                  <Button variant="outlined" size="small">
                    Configure Rules
                  </Button>
                </Box>
              </Alert>
            </Grid>
          </Grid>
        </Grid>
      </Grid>

      {/* Add CRM Dialog */}
      <Dialog 
        open={showAddDialog} 
        onClose={() => setShowAddDialog(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>Connect CRM System</DialogTitle>
        <DialogContent>
          <Grid container spacing={spacing} sx={{ mt: 1 }}>
            <Grid size={{ xs: 12, md: 6 }}>
              <FormControl fullWidth sx={{ mb: spacing * 2 }}>
                <InputLabel>Select CRM System</InputLabel>
                <Select
                  value={selectedCrm}
                  label="Select CRM System"
                  onChange={(e) => setSelectedCrm(e.target.value)}
                >
                  {availableCrmSystems.map((crm) => (
                    <MenuItem key={crm.name} value={crm.name}>
                      {crm.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                label="API Key"
                placeholder="Enter your CRM API key"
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
                label="Sync contacts"
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <FormControlLabel
                control={<Switch defaultChecked />}
                label="Sync leads"
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <FormControlLabel
                control={<Switch />}
                label="Sync opportunities"
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowAddDialog(false)}>Cancel</Button>
          <Button variant="contained" onClick={() => setShowAddDialog(false)}>
            Connect CRM
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
} 