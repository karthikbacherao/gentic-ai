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
  ReceiptLong,
  Add,
  Settings,
  Sync,
  CheckCircle,
  Error,
  Warning,
  TrendingUp,
  Support,
  BugReport,
  Assignment,
  Schedule,
  PriorityHigh,
} from '@mui/icons-material';
import { DataGrid, GridColDef } from '@mui/x-data-grid';
import { LineChart, PieChart } from '@mui/x-charts';

interface TicketingIntegrationsProps {
  variant?: 'standard' | 'compact' | 'dense';
}

interface TicketingIntegration {
  id: string;
  name: string;
  status: 'connected' | 'disconnected' | 'error' | 'pending';
  lastSync: string;
  totalTickets: number;
  openTickets: number;
  resolvedTickets: number;
  avgResolutionTime: string;
  dataTransferred: number;
  apiCalls: number;
  icon: React.ReactNode;
  color: string;
  features: string[];
}

const ticketingIntegrations: TicketingIntegration[] = [
  {
    id: 'zendesk',
    name: 'Zendesk',
    status: 'connected',
    lastSync: '2 minutes ago',
    totalTickets: 1250,
    openTickets: 45,
    resolvedTickets: 1205,
    avgResolutionTime: '4.2 hours',
    dataTransferred: 450,
    apiCalls: 18,
    icon: <Support />,
    color: 'primary.main',
    features: ['Ticket Management', 'Customer Support', 'Knowledge Base', 'Analytics'],
  },
  {
    id: 'freshdesk',
    name: 'Freshdesk',
    status: 'connected',
    lastSync: '5 minutes ago',
    totalTickets: 890,
    openTickets: 32,
    resolvedTickets: 858,
    avgResolutionTime: '3.8 hours',
    dataTransferred: 320,
    apiCalls: 15,
    icon: <Support />,
    color: 'secondary.main',
    features: ['Help Desk', 'Ticket Management', 'Automation', 'Multi-channel Support'],
  },
  {
    id: 'intercom',
    name: 'Intercom',
    status: 'connected',
    lastSync: '1 hour ago',
    totalTickets: 650,
    openTickets: 28,
    resolvedTickets: 622,
    avgResolutionTime: '2.5 hours',
    dataTransferred: 280,
    apiCalls: 12,
    icon: <Support />,
    color: 'success.main',
    features: ['Customer Messaging', 'Help Desk', 'Chat Support', 'Conversations'],
  },
  {
    id: 'jira',
    name: 'Jira Service Desk',
    status: 'disconnected',
    lastSync: 'Never',
    totalTickets: 0,
    openTickets: 0,
    resolvedTickets: 0,
    avgResolutionTime: '0 hours',
    dataTransferred: 0,
    apiCalls: 0,
    icon: <BugReport />,
    color: 'warning.main',
    features: ['IT Service Management', 'Bug Tracking', 'Project Management', 'Workflow Automation'],
  },
  {
    id: 'servicenow',
    name: 'ServiceNow',
    status: 'error',
    lastSync: '2 hours ago',
    totalTickets: 0,
    openTickets: 0,
    resolvedTickets: 0,
    avgResolutionTime: '0 hours',
    dataTransferred: 0,
    apiCalls: 0,
    icon: <Assignment />,
    color: 'error.main',
    features: ['IT Service Management', 'Workflow Automation', 'Asset Management', 'Change Management'],
  },
];

const availableTicketingSystems = [
  {
    name: 'Zendesk',
    description: 'Customer service platform',
    icon: <Support />,
    color: 'primary.main',
    features: ['Ticket Management', 'Customer Support', 'Knowledge Base', 'Analytics', 'Multi-channel'],
    setupTime: '5 minutes',
  },
  {
    name: 'Freshdesk',
    description: 'Cloud-based help desk software',
    icon: <Support />,
    color: 'secondary.main',
    features: ['Help Desk', 'Ticket Management', 'Automation', 'Multi-channel Support', 'Self-service'],
    setupTime: '4 minutes',
  },
  {
    name: 'Intercom',
    description: 'Customer messaging platform',
    icon: <Support />,
    color: 'success.main',
    features: ['Customer Messaging', 'Help Desk', 'Chat Support', 'Conversations', 'Automation'],
    setupTime: '3 minutes',
  },
  {
    name: 'Jira Service Desk',
    description: 'IT service management platform',
    icon: <BugReport />,
    color: 'warning.main',
    features: ['IT Service Management', 'Bug Tracking', 'Project Management', 'Workflow Automation'],
    setupTime: '6 minutes',
  },
  {
    name: 'ServiceNow',
    description: 'Enterprise service management',
    icon: <Assignment />,
    color: 'error.main',
    features: ['IT Service Management', 'Workflow Automation', 'Asset Management', 'Change Management'],
    setupTime: '8 minutes',
  },
];

const ticketData = [
  { date: '2024-01-01', totalTickets: 1200, openTickets: 50, resolvedTickets: 1150 },
  { date: '2024-01-02', totalTickets: 1220, openTickets: 48, resolvedTickets: 1172 },
  { date: '2024-01-03', totalTickets: 1240, openTickets: 46, resolvedTickets: 1194 },
  { date: '2024-01-04', totalTickets: 1260, openTickets: 44, resolvedTickets: 1216 },
  { date: '2024-01-05', totalTickets: 1280, openTickets: 42, resolvedTickets: 1238 },
  { date: '2024-01-06', totalTickets: 1300, openTickets: 40, resolvedTickets: 1260 },
  { date: '2024-01-07', totalTickets: 1320, openTickets: 38, resolvedTickets: 1282 },
];

const columns: GridColDef[] = [
  {
    field: 'name',
    headerName: 'System',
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
    field: 'totalTickets',
    headerName: 'Total Tickets',
    width: 140,
    renderCell: (params) => (
      <Typography variant="body2">
        {params.value.toLocaleString()}
      </Typography>
    ),
  },
  {
    field: 'openTickets',
    headerName: 'Open',
    width: 100,
    renderCell: (params) => (
      <Typography variant="body2">
        {params.value.toLocaleString()}
      </Typography>
    ),
  },
  {
    field: 'resolvedTickets',
    headerName: 'Resolved',
    width: 120,
    renderCell: (params) => (
      <Typography variant="body2">
        {params.value.toLocaleString()}
      </Typography>
    ),
  },
  {
    field: 'avgResolutionTime',
    headerName: 'Avg Resolution',
    width: 150,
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

export default function TicketingIntegrations({ variant = 'standard' }: TicketingIntegrationsProps) {
  const spacing = variant === 'compact' ? 2 : variant === 'dense' ? 1 : 3;
  const [showAddDialog, setShowAddDialog] = React.useState(false);
  const [selectedSystem, setSelectedSystem] = React.useState<string>('');

  const totalTickets = ticketingIntegrations.reduce((sum, i) => sum + i.totalTickets, 0);
  const openTickets = ticketingIntegrations.reduce((sum, i) => sum + i.openTickets, 0);
  const resolvedTickets = ticketingIntegrations.reduce((sum, i) => sum + i.resolvedTickets, 0);
  const connectedIntegrations = ticketingIntegrations.filter(i => i.status === 'connected').length;

  const pieChartData = [
    { id: 0, value: openTickets, label: 'Open Tickets', color: 'warning.main' },
    { id: 1, value: resolvedTickets, label: 'Resolved Tickets', color: 'success.main' },
  ];

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' }, mx: 'auto', overflowX: 'hidden', p: spacing }}>
      <Typography variant="h4" gutterBottom sx={{ mb: spacing * 2 }}>
        Ticketing Integrations
      </Typography>

      <Typography variant="body1" color="text.secondary" sx={{ mb: spacing * 3 }}>
        Connect your AI agents with ticketing and support systems to automate customer service workflows.
      </Typography>

      {/* Ticketing Stats */}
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
                    Connected Systems
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: 'primary.main' }}>
                  <ReceiptLong />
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
                    {totalTickets.toLocaleString()}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Total Tickets
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: 'success.main' }}>
                  <Assignment />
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
                    {openTickets.toLocaleString()}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Open Tickets
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: 'warning.main' }}>
                  <PriorityHigh />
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
                    {resolvedTickets.toLocaleString()}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Resolved Tickets
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: 'info.main' }}>
                  <CheckCircle />
                </Avatar>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Grid container spacing={spacing} sx={{ width: '100%', overflowX: 'hidden' }}>
        {/* Available Ticketing Systems */}
        <Grid size={{ xs: 12, lg: 4 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: spacing * 2 }}>
                <Typography variant="h6">
                  Available Systems
                </Typography>
                <Button
                  variant="contained"
                  startIcon={<Add />}
                  onClick={() => setShowAddDialog(true)}
                >
                  Add System
                </Button>
              </Box>
              <List>
                {availableTicketingSystems.map((system, index) => (
                  <React.Fragment key={system.name}>
                    <ListItem disablePadding>
                      <ListItemButton>
                        <ListItemIcon>
                          <Avatar sx={{ bgcolor: system.color }}>
                            {system.icon}
                          </Avatar>
                        </ListItemIcon>
                        <ListItemText
                          primary={system.name}
                          secondary={
                            <Box>
                              <Typography variant="body2" sx={{ mb: 1 }}>
                                {system.description}
                              </Typography>
                              <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                                {system.features.slice(0, 3).map((feature, idx) => (
                                  <Chip key={idx} label={feature} size="small" variant="outlined" />
                                ))}
                              </Box>
                              <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                                Setup time: {system.setupTime}
                              </Typography>
                            </Box>
                          }
                        />
                      </ListItemButton>
                    </ListItem>
                    {index < availableTicketingSystems.length - 1 && <Divider />}
                  </React.Fragment>
                ))}
              </List>
            </CardContent>
          </Card>

          {/* Ticket Distribution Chart */}
          <Card sx={{ mt: spacing * 2 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ mb: spacing * 2 }}>
                Ticket Distribution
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

        {/* Ticketing Integrations Data Grid */}
        <Grid size={{ xs: 12, lg: 8 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: spacing * 2 }}>
                <Typography variant="h6">
                  Connected Ticketing Systems
                </Typography>
                <Button variant="outlined" startIcon={<Sync />}>
                  Sync All
                </Button>
              </Box>
              <DataGrid
                rows={ticketingIntegrations}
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

          {/* Ticket Performance Chart */}
          <Card sx={{ mt: spacing * 2 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ mb: spacing * 2 }}>
                Ticket Performance
              </Typography>
              <LineChart
                dataset={ticketData}
                xAxis={[{ dataKey: 'date', scaleType: 'time' }]}
                series={[
                  { dataKey: 'totalTickets', label: 'Total Tickets', color: 'primary.main' },
                  { dataKey: 'openTickets', label: 'Open Tickets', color: 'warning.main' },
                  { dataKey: 'resolvedTickets', label: 'Resolved Tickets', color: 'success.main' },
                ]}
                height={300}
              />
            </CardContent>
          </Card>

          {/* Integration Alerts */}
          <Grid container spacing={spacing} sx={{ mt: spacing * 2, width: '100%', overflowX: 'hidden' }}>
            <Grid size={{ xs: 12, md: 6 }}>
              <Alert severity="info">
                <AlertTitle>Automated Ticket Creation</AlertTitle>
                AI agents can automatically create tickets when they can't resolve customer issues.
                <Box sx={{ mt: 1 }}>
                  <Button variant="outlined" size="small">
                    Configure Rules
                  </Button>
                </Box>
              </Alert>
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Alert severity="success">
                <AlertTitle>Smart Escalation</AlertTitle>
                Automatically escalate tickets based on priority, customer type, and issue complexity.
                <Box sx={{ mt: 1 }}>
                  <Button variant="outlined" size="small">
                    Setup Escalation
                  </Button>
                </Box>
              </Alert>
            </Grid>
          </Grid>
        </Grid>
      </Grid>

      {/* Add System Dialog */}
      <Dialog 
        open={showAddDialog} 
        onClose={() => setShowAddDialog(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>Connect Ticketing System</DialogTitle>
        <DialogContent>
          <Grid container spacing={spacing} sx={{ mt: 1 }}>
            <Grid size={{ xs: 12, md: 6 }}>
              <FormControl fullWidth sx={{ mb: spacing * 2 }}>
                <InputLabel>Select System</InputLabel>
                <Select
                  value={selectedSystem}
                  label="Select System"
                  onChange={(e) => setSelectedSystem(e.target.value)}
                >
                  {availableTicketingSystems.map((system) => (
                    <MenuItem key={system.name} value={system.name}>
                      {system.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                label="API Key"
                placeholder="Enter your system API key"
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
                label="Sync tickets"
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <FormControlLabel
                control={<Switch defaultChecked />}
                label="Sync customer data"
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <FormControlLabel
                control={<Switch defaultChecked />}
                label="Auto-create tickets"
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowAddDialog(false)}>Cancel</Button>
          <Button variant="contained" onClick={() => setShowAddDialog(false)}>
            Connect System
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
} 