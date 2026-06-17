// @ts-nocheck
"use client";

import * as React from 'react';
import { styled } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Divider from '@mui/material/Divider';
import Tooltip from '@mui/material/Tooltip';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import TextField from '@mui/material/TextField';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import Chip from '@mui/material/Chip';
import Avatar from '@mui/material/Avatar';
import Switch from '@mui/material/Switch';
import FormControlLabel from '@mui/material/FormControlLabel';
import Alert from '@mui/material/Alert';
import Snackbar from '@mui/material/Snackbar';
import { DataGrid, GridColDef } from '@mui/x-data-grid';
import { BarChart } from '@mui/x-charts/BarChart';
import { LineChart } from '@mui/x-charts/LineChart';
import { PieChart } from '@mui/x-charts/PieChart';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import SecurityIcon from '@mui/icons-material/Security';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorIcon from '@mui/icons-material/Error';
import WarningIcon from '@mui/icons-material/Warning';
import InfoIcon from '@mui/icons-material/Info';
import DownloadIcon from '@mui/icons-material/Download';
import RefreshIcon from '@mui/icons-material/Refresh';
import FilterListIcon from '@mui/icons-material/FilterList';
import SearchIcon from '@mui/icons-material/Search';
import { useRouter } from 'next/navigation';
import StatCard from '../components/StatCard';
import { auditData, AuditSecurityEvent } from './demo-data/auditData';
import { type ShellPageProps } from './shell-page-props';

interface AuditEvent {
  id: string;
  timestamp: string;
  user: string;
  action: string;
  resource: string;
  category: 'security' | 'user_activity' | 'system' | 'data_access' | 'configuration';
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'success' | 'failure' | 'warning' | 'info';
  ipAddress: string;
  userAgent: string;
  details: string;
  sessionId: string;
}

export type AuditLogsPageProps = ShellPageProps & {
  auditEvents?: AuditEvent[];
};

type SecurityEvent = AuditSecurityEvent;

interface UserActivity {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  action: string;
  resource: string;
  ipAddress: string;
  location: string;
  sessionDuration: number;
  success: boolean;
}

export default function AuditLogs({
  title = 'Audit Logs',
  subtitle = 'Monitor security events, user activities, and system changes',
  auditEvents: auditEventsOverride,
}: AuditLogsPageProps = {}) {
  const router = useRouter();
  const [auditEvents, setAuditEvents] = React.useState<AuditEvent[]>(
    auditEventsOverride ?? auditData.events,
  );
  const [securityEvents, setSecurityEvents] = React.useState<SecurityEvent[]>(auditData.securityEvents);
  const [userActivities, setUserActivities] = React.useState<UserActivity[]>(auditData.userActivities);
  const [selectedEvent, setSelectedEvent] = React.useState<AuditEvent | null>(null);
  const [selectedSecurityEvent, setSelectedSecurityEvent] = React.useState<SecurityEvent | null>(null);
  const [eventDialogOpen, setEventDialogOpen] = React.useState(false);
  const [securityDialogOpen, setSecurityDialogOpen] = React.useState(false);
  const [snackbar, setSnackbar] = React.useState<{ open: boolean; message: string; severity: 'success' | 'error' | 'info' }>({
    open: false,
    message: '',
    severity: 'info',
  });

  const auditStats = {
    totalEvents: auditEvents.length,
    securityEvents: securityEvents.length,
    criticalEvents: auditEvents.filter(e => e.severity === 'critical').length,
    failedEvents: auditEvents.filter(e => e.status === 'failure').length,
    totalUsers: new Set(auditEvents.map(e => e.user)).size,
    averageSessionDuration: Math.round(userActivities.reduce((sum, ua) => sum + ua.sessionDuration, 0) / userActivities.length),
  };

  const stats = [
    {
      title: 'Total Events',
      value: auditStats.totalEvents.toString(),
      trend: 'up',
      trendValue: '+15%',
      interval: 'this week',
      data: [1200, 1350, 1420, 1580, 1650, 1720, 1850],
    },
    {
      title: 'Security Events',
      value: auditStats.securityEvents.toString(),
      trend: 'down',
      trendValue: '-8%',
      interval: 'this week',
      data: [45, 42, 38, 35, 32, 30, 28],
    },
    {
      title: 'Critical Events',
      value: auditStats.criticalEvents.toString(),
      trend: 'down',
      trendValue: '-12%',
      interval: 'this week',
      data: [8, 7, 6, 5, 4, 3, 2],
    },
    {
      title: 'Avg Session (min)',
      value: auditStats.averageSessionDuration.toString(),
      trend: 'up',
      trendValue: '+5%',
      interval: 'this week',
      data: [25, 26, 27, 28, 29, 30, 31],
    },
  ] as const;

  const eventColumns: GridColDef[] = [
    {
      field: 'timestamp',
      headerName: 'Timestamp',
      width: 180,
      renderCell: (params) => new Date(params.value).toLocaleString(),
    },
    {
      field: 'user',
      headerName: 'User',
      width: 150,
      renderCell: (params) => (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Avatar sx={{ width: 24, height: 24, fontSize: '0.75rem' }}>
            {params.value.charAt(0).toUpperCase()}
          </Avatar>
          <Typography variant="body2">
            {params.value}
          </Typography>
        </Box>
      ),
    },
    {
      field: 'action',
      headerName: 'Action',
      width: 150,
    },
    {
      field: 'resource',
      headerName: 'Resource',
      width: 200,
    },
    {
      field: 'category',
      headerName: 'Category',
      width: 120,
      renderCell: (params) => (
        <Chip
          label={params.value.replace('_', ' ')}
          size="small"
          color={getCategoryColor(params.value)}
          variant="outlined"
        />
      ),
    },
    {
      field: 'severity',
      headerName: 'Severity',
      width: 100,
      renderCell: (params) => (
        <Chip
          label={params.value}
          size="small"
          color={getSeverityColor(params.value)}
          variant="filled"
        />
      ),
    },
    {
      field: 'status',
      headerName: 'Status',
      width: 100,
      renderCell: (params) => (
        <Chip
          label={params.value}
          size="small"
          color={getStatusColor(params.value)}
          variant="filled"
        />
      ),
    },
    {
      field: 'ipAddress',
      headerName: 'IP Address',
      width: 130,
      renderCell: (params) => (
        <Typography variant="body2" fontFamily="monospace">
          {params.value}
        </Typography>
      ),
    },
    {
      field: 'actions',
      headerName: 'Actions',
      width: 100,
      sortable: false,
      renderCell: (params) => (
        <IconButton
          size="small"
          onClick={() => handleViewEvent(params.row)}
        >
          <InfoIcon />
        </IconButton>
      ),
    },
  ];

  const securityColumns: GridColDef[] = [
    {
      field: 'timestamp',
      headerName: 'Timestamp',
      width: 180,
      renderCell: (params) => new Date(params.value).toLocaleString(),
    },
    {
      field: 'eventType',
      headerName: 'Event Type',
      width: 150,
      renderCell: (params) => (
        <Chip
          label={params.value.replace('_', ' ')}
          size="small"
          color="primary"
          variant="outlined"
        />
      ),
    },
    {
      field: 'severity',
      headerName: 'Severity',
      width: 100,
      renderCell: (params) => (
        <Chip
          label={params.value}
          size="small"
          color={getSeverityColor(params.value)}
          variant="filled"
        />
      ),
    },
    {
      field: 'source',
      headerName: 'Source',
      width: 150,
    },
    {
      field: 'target',
      headerName: 'Target',
      width: 150,
    },
    {
      field: 'description',
      headerName: 'Description',
      flex: 1,
      minWidth: 200,
    },
    {
      field: 'status',
      headerName: 'Status',
      width: 120,
      renderCell: (params) => (
        <Chip
          label={params.value}
          size="small"
          color={getSecurityStatusColor(params.value)}
          variant="filled"
        />
      ),
    },
    {
      field: 'assignedTo',
      headerName: 'Assigned To',
      width: 120,
    },
    {
      field: 'actions',
      headerName: 'Actions',
      width: 100,
      sortable: false,
      renderCell: (params) => (
        <IconButton
          size="small"
          onClick={() => handleViewSecurityEvent(params.row)}
        >
          <EditIcon />
        </IconButton>
      ),
    },
  ];

  const activityColumns: GridColDef[] = [
    {
      field: 'timestamp',
      headerName: 'Timestamp',
      width: 180,
      renderCell: (params) => new Date(params.value).toLocaleString(),
    },
    {
      field: 'userName',
      headerName: 'User',
      width: 150,
      renderCell: (params) => (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Avatar sx={{ width: 24, height: 24, fontSize: '0.75rem' }}>
            {params.value.charAt(0).toUpperCase()}
          </Avatar>
          <Typography variant="body2">
            {params.value}
          </Typography>
        </Box>
      ),
    },
    {
      field: 'action',
      headerName: 'Action',
      width: 150,
    },
    {
      field: 'resource',
      headerName: 'Resource',
      width: 200,
    },
    {
      field: 'ipAddress',
      headerName: 'IP Address',
      width: 130,
      renderCell: (params) => (
        <Typography variant="body2" fontFamily="monospace">
          {params.value}
        </Typography>
      ),
    },
    {
      field: 'location',
      headerName: 'Location',
      width: 120,
    },
    {
      field: 'sessionDuration',
      headerName: 'Session (min)',
      width: 120,
      renderCell: (params) => `${params.value} min`,
    },
    {
      field: 'success',
      headerName: 'Success',
      width: 100,
      renderCell: (params) => (
        <Chip
          label={params.value ? 'Yes' : 'No'}
          size="small"
          color={params.value ? 'success' : 'error'}
          variant="filled"
        />
      ),
    },
  ];

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'security': return 'error';
      case 'user_activity': return 'primary';
      case 'system': return 'secondary';
      case 'data_access': return 'warning';
      case 'configuration': return 'info';
      default: return 'default';
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'error';
      case 'high': return 'warning';
      case 'medium': return 'info';
      case 'low': return 'success';
      default: return 'default';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'success': return 'success';
      case 'failure': return 'error';
      case 'warning': return 'warning';
      case 'info': return 'info';
      default: return 'default';
    }
  };

  const getSecurityStatusColor = (status: string) => {
    switch (status) {
      case 'resolved': return 'success';
      case 'investigating': return 'warning';
      case 'open': return 'error';
      case 'false_positive': return 'info';
      default: return 'default';
    }
  };

  const handleViewEvent = (event: AuditEvent) => {
    setSelectedEvent(event);
    setEventDialogOpen(true);
  };

  const handleViewSecurityEvent = (event: SecurityEvent) => {
    setSelectedSecurityEvent(event);
    setSecurityDialogOpen(true);
  };

  const handleRefreshData = () => {
    setSnackbar({
      open: true,
      message: 'Audit logs refreshed',
      severity: 'success',
    });
  };

  const handleExportData = () => {
    setSnackbar({
      open: true,
      message: 'Audit report exported',
      severity: 'success',
    });
  };

  const handleFilterLogs = () => {
    setSnackbar({
      open: true,
      message: 'Log filters applied',
      severity: 'info',
    });
  };

  // Chart data
  const eventCategoryDistribution = [
    { category: 'Security', count: auditEvents.filter(e => e.category === 'security').length },
    { category: 'User Activity', count: auditEvents.filter(e => e.category === 'user_activity').length },
    { category: 'System', count: auditEvents.filter(e => e.category === 'system').length },
    { category: 'Data Access', count: auditEvents.filter(e => e.category === 'data_access').length },
    { category: 'Configuration', count: auditEvents.filter(e => e.category === 'configuration').length },
  ];

  const severityDistribution = [
    { severity: 'Critical', count: auditEvents.filter(e => e.severity === 'critical').length },
    { severity: 'High', count: auditEvents.filter(e => e.severity === 'high').length },
    { severity: 'Medium', count: auditEvents.filter(e => e.severity === 'medium').length },
    { severity: 'Low', count: auditEvents.filter(e => e.severity === 'low').length },
  ];

  const eventTrend = [
    { hour: '00:00', events: 45 },
    { hour: '04:00', events: 32 },
    { hour: '08:00', events: 78 },
    { hour: '12:00', events: 95 },
    { hour: '16:00', events: 112 },
    { hour: '20:00', events: 67 },
  ];

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' } }}>
      {/* Header */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Audit Logs
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Monitor and analyze system activities, security events, and user actions
        </Typography>
      </Box>

      {/* Stats Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {stats.map((stat, index) => (
          <Grid key={index} size={{ xs: 12, sm: 6, lg: 3 }}>
            <StatCard {...stat} data={[...stat.data]} />
          </Grid>
        ))}
      </Grid>

      {/* Action Buttons */}
      <Box sx={{ mb: 3, display: 'flex', gap: 2, flexWrap: 'wrap' }}>
        <Button
          variant="outlined"
          startIcon={<RefreshIcon />}
          onClick={handleRefreshData}
        >
          Refresh Logs
        </Button>
        <Button
          variant="outlined"
          startIcon={<FilterListIcon />}
          onClick={handleFilterLogs}
        >
          Filter Logs
        </Button>
        <Button
          variant="outlined"
          startIcon={<DownloadIcon />}
          onClick={handleExportData}
        >
          Export Report
        </Button>
        <Button
          variant="contained"
          startIcon={<SearchIcon />}
          onClick={() => router.push('/ai-agent/security/audit-search')}
        >
          Advanced Search
        </Button>
      </Box>

      {/* Charts Section */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Event Categories
              </Typography>
              <Box sx={{ height: 300 }}>
                <PieChart
                  series={[
                    {
                      data: [
                        { id: 0, value: 40, label: 'Security Events', color: '#f44336' },
                        { id: 1, value: 25, label: 'User Activity', color: '#2196f3' },
                        { id: 2, value: 15, label: 'System Events', color: '#9c27b0' },
                        { id: 3, value: 12, label: 'Data Access', color: '#ff9800' },
                        { id: 4, value: 8, label: 'Configuration', color: '#00bcd4' },
                      ],
                    },
                  ]}
                  height={300}
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Severity Distribution
              </Typography>
              <Box sx={{ height: 300 }}>
                <BarChart
                  dataset={severityDistribution}
                  xAxis={[{ dataKey: 'severity', scaleType: 'band' }]}
                  series={[
                    { dataKey: 'count', label: 'Events', color: '#4caf50' },
                  ]}
                  height={300}
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Event Trend (24h)
              </Typography>
              <Box sx={{ height: 300 }}>
                <LineChart
                  dataset={eventTrend}
                  xAxis={[{ dataKey: 'hour', scaleType: 'band' }]}
                  series={[
                    { dataKey: 'events', label: 'Events', color: '#ff9800' },
                  ]}
                  height={300}
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Audit Events Table */}
      <Card sx={{ mb: 4 }}>
        <CardContent>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="h6">
              Recent Audit Events
            </Typography>
            <Button
              variant="outlined"
              size="small"
              onClick={() => router.push('/ai-agent/security/audit-events')}
            >
              View All
            </Button>
          </Box>
          <Box sx={{ height: 400 }}>
            <DataGrid
              rows={auditEvents}
              columns={eventColumns}
              initialState={{
                pagination: {
                  paginationModel: { page: 0, pageSize: 5 },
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
          </Box>
        </CardContent>
      </Card>

      {/* Security Events and User Activities Grid */}
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, lg: 6 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Security Events
              </Typography>
              <Box sx={{ height: 400 }}>
                <DataGrid
                  rows={securityEvents}
                  columns={securityColumns}
                  initialState={{
                    pagination: {
                      paginationModel: { page: 0, pageSize: 5 },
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
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, lg: 6 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                User Activities
              </Typography>
              <Box sx={{ height: 400 }}>
                <DataGrid
                  rows={userActivities}
                  columns={activityColumns}
                  initialState={{
                    pagination: {
                      paginationModel: { page: 0, pageSize: 5 },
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
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Event Details Dialog */}
      <Dialog open={eventDialogOpen} onClose={() => setEventDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          Audit Event Details
        </DialogTitle>
        <DialogContent>
          <Stack spacing={3} sx={{ mt: 1 }}>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  label="Timestamp"
                  defaultValue={selectedEvent ? new Date(selectedEvent.timestamp).toLocaleString() : ''}
                  disabled
                />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  label="User"
                  defaultValue={selectedEvent?.user || ''}
                  disabled
                />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  label="Action"
                  defaultValue={selectedEvent?.action || ''}
                  disabled
                />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  label="Resource"
                  defaultValue={selectedEvent?.resource || ''}
                  disabled
                />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  label="IP Address"
                  defaultValue={selectedEvent?.ipAddress || ''}
                  disabled
                />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  label="Session ID"
                  defaultValue={selectedEvent?.sessionId || ''}
                  disabled
                />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  multiline
                  rows={4}
                  label="Details"
                  defaultValue={selectedEvent?.details || ''}
                  disabled
                />
              </Grid>
            </Grid>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEventDialogOpen(false)}>
            Close
          </Button>
        </DialogActions>
      </Dialog>

      {/* Security Event Details Dialog */}
      <Dialog open={securityDialogOpen} onClose={() => setSecurityDialogOpen(false)} maxWidth="lg" fullWidth>
        <DialogTitle>
          Security Event Details
        </DialogTitle>
        <DialogContent>
          <Stack spacing={3} sx={{ mt: 1 }}>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  label="Timestamp"
                  defaultValue={selectedSecurityEvent ? new Date(selectedSecurityEvent.timestamp).toLocaleString() : ''}
                  disabled
                />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  label="Event Type"
                  defaultValue={selectedSecurityEvent?.eventType.replace('_', ' ') || ''}
                  disabled
                />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  label="Source"
                  defaultValue={selectedSecurityEvent?.source || ''}
                  disabled
                />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  label="Target"
                  defaultValue={selectedSecurityEvent?.target || ''}
                  disabled
                />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  label="Assigned To"
                  defaultValue={selectedSecurityEvent?.assignedTo || ''}
                />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <FormControl fullWidth>
                  <InputLabel>Status</InputLabel>
                  <Select
                    label="Status"
                    defaultValue={selectedSecurityEvent?.status || ''}
                  >
                    <MenuItem value="open">Open</MenuItem>
                    <MenuItem value="investigating">Investigating</MenuItem>
                    <MenuItem value="resolved">Resolved</MenuItem>
                    <MenuItem value="false_positive">False Positive</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  multiline
                  rows={3}
                  label="Description"
                  defaultValue={selectedSecurityEvent?.description || ''}
                  disabled
                />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  multiline
                  rows={3}
                  label="Resolution"
                  defaultValue={selectedSecurityEvent?.resolution || ''}
                  placeholder="Enter resolution details..."
                />
              </Grid>
            </Grid>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSecurityDialogOpen(false)}>
            Cancel
          </Button>
          <Button variant="contained">
            Update Event
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
      >
        <Alert
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          severity={snackbar.severity}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
} 