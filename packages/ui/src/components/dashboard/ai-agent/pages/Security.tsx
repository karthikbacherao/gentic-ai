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
import { LineChart } from '@mui/x-charts/LineChart';
import { BarChart } from '@mui/x-charts/BarChart';
import { PieChart } from '@mui/x-charts/PieChart';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import SecurityIcon from '@mui/icons-material/Security';
import ShieldIcon from '@mui/icons-material/Shield';
import WarningIcon from '@mui/icons-material/Warning';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorIcon from '@mui/icons-material/Error';
import InfoIcon from '@mui/icons-material/Info';
import LockIcon from '@mui/icons-material/Lock';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import RefreshIcon from '@mui/icons-material/Refresh';
import DownloadIcon from '@mui/icons-material/Download';
import { useRouter } from 'next/navigation';
import StatCard from '../components/StatCard';
import { securityData } from './demo-data/securityData';
import { shellPath, type ShellPageProps } from './shell-page-props';

export type SecurityPageProps = ShellPageProps & {
  integrationAuditsLast7d?: number;
  totalRedactions?: number;
  activityLast7d?: number;
};

interface SecurityEvent {
  id: string;
  timestamp: string;
  eventType: 'authentication' | 'authorization' | 'data_access' | 'system_change' | 'threat_detected';
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  source: string;
  user: string;
  ipAddress: string;
  status: 'resolved' | 'investigating' | 'open';
  assignedTo?: string;
}

interface ComplianceCheck {
  id: string;
  name: string;
  category: 'gdpr' | 'ccpa' | 'hipaa' | 'sox' | 'pci_dss';
  status: 'compliant' | 'non_compliant' | 'pending' | 'exempt';
  lastChecked: string;
  nextCheck: string;
  description: string;
  riskLevel: 'low' | 'medium' | 'high';
  actions: string[];
}

interface ThreatIntelligence {
  id: string;
  threatType: string;
  source: string;
  confidence: number;
  firstSeen: string;
  lastSeen: string;
  affectedSystems: string[];
  status: 'active' | 'mitigated' | 'false_positive';
}

export default function Security({
  title = 'Security & Compliance',
  subtitle = 'Monitor security events, compliance status, and threat intelligence',
  basePath = '/ai-agent/security',
}: SecurityPageProps = {}) {
  const router = useRouter();
  const [securityEvents, setSecurityEvents] = React.useState<SecurityEvent[]>(securityData.events);
  const [complianceChecks, setComplianceChecks] = React.useState<ComplianceCheck[]>(securityData.compliance);
  const [threatIntelligence, setThreatIntelligence] = React.useState<ThreatIntelligence[]>(securityData.threats);
  const [selectedEvent, setSelectedEvent] = React.useState<SecurityEvent | null>(null);
  const [eventDialogOpen, setEventDialogOpen] = React.useState(false);
  const [snackbar, setSnackbar] = React.useState<{ open: boolean; message: string; severity: 'success' | 'error' | 'info' }>({
    open: false,
    message: '',
    severity: 'info',
  });

  const securityStats = {
    totalEvents: securityEvents.length,
    criticalEvents: securityEvents.filter(e => e.severity === 'critical').length,
    complianceScore: Math.round((complianceChecks.filter(c => c.status === 'compliant').length / complianceChecks.length) * 100),
    activeThreats: threatIntelligence.filter(t => t.status === 'active').length,
  };

  const stats = [
    {
      title: 'Security Events',
      value: securityStats.totalEvents.toString(),
      trend: 'down',
      trendValue: '-12%',
      interval: 'this week',
      data: [45, 42, 38, 35, 32, 28, 25],
    },
    {
      title: 'Critical Alerts',
      value: securityStats.criticalEvents.toString(),
      trend: 'down',
      trendValue: '-3',
      interval: 'this week',
      data: [8, 7, 6, 5, 4, 3, 2],
    },
    {
      title: 'Compliance Score',
      value: `${securityStats.complianceScore}%`,
      trend: 'up',
      trendValue: '+5%',
      interval: 'this month',
      data: [85, 87, 89, 91, 93, 95, 97],
    },
    {
      title: 'Active Threats',
      value: securityStats.activeThreats.toString(),
      trend: 'down',
      trendValue: '-2',
      interval: 'this week',
      data: [12, 11, 10, 9, 8, 7, 6],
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
      field: 'eventType',
      headerName: 'Event Type',
      width: 150,
      renderCell: (params) => (
        <Chip
          label={params.value.replace('_', ' ')}
          size="small"
          color={getEventTypeColor(params.value)}
          variant="outlined"
        />
      ),
    },
    {
      field: 'severity',
      headerName: 'Severity',
      width: 120,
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
      field: 'description',
      headerName: 'Description',
      flex: 1,
      minWidth: 200,
    },
    {
      field: 'source',
      headerName: 'Source',
      width: 150,
    },
    {
      field: 'user',
      headerName: 'User',
      width: 150,
    },
    {
      field: 'status',
      headerName: 'Status',
      width: 130,
      renderCell: (params) => (
        <Chip
          label={params.value}
          size="small"
          color={getStatusColor(params.value)}
          variant="outlined"
        />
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
          <VisibilityIcon />
        </IconButton>
      ),
    },
  ];

  const complianceColumns: GridColDef[] = [
    {
      field: 'name',
      headerName: 'Check Name',
      flex: 1,
      minWidth: 200,
    },
    {
      field: 'category',
      headerName: 'Category',
      width: 120,
      renderCell: (params) => (
        <Chip
          label={params.value.toUpperCase()}
          size="small"
          color="primary"
          variant="outlined"
        />
      ),
    },
    {
      field: 'status',
      headerName: 'Status',
      width: 130,
      renderCell: (params) => (
        <Chip
          label={params.value.replace('_', ' ')}
          size="small"
          color={getComplianceStatusColor(params.value)}
          variant="filled"
        />
      ),
    },
    {
      field: 'riskLevel',
      headerName: 'Risk Level',
      width: 120,
      renderCell: (params) => (
        <Chip
          label={params.value}
          size="small"
          color={getRiskLevelColor(params.value)}
          variant="outlined"
        />
      ),
    },
    {
      field: 'lastChecked',
      headerName: 'Last Checked',
      width: 150,
      renderCell: (params) => new Date(params.value).toLocaleDateString(),
    },
    {
      field: 'nextCheck',
      headerName: 'Next Check',
      width: 150,
      renderCell: (params) => new Date(params.value).toLocaleDateString(),
    },
  ];

  const threatColumns: GridColDef[] = [
    {
      field: 'threatType',
      headerName: 'Threat Type',
      flex: 1,
      minWidth: 200,
    },
    {
      field: 'source',
      headerName: 'Source',
      width: 150,
    },
    {
      field: 'confidence',
      headerName: 'Confidence',
      width: 120,
      renderCell: (params) => `${params.value}%`,
    },
    {
      field: 'firstSeen',
      headerName: 'First Seen',
      width: 150,
      renderCell: (params) => new Date(params.value).toLocaleDateString(),
    },
    {
      field: 'status',
      headerName: 'Status',
      width: 130,
      renderCell: (params) => (
        <Chip
          label={params.value}
          size="small"
          color={getThreatStatusColor(params.value)}
          variant="filled"
        />
      ),
    },
  ];

  const getEventTypeColor = (type: string) => {
    switch (type) {
      case 'authentication': return 'primary';
      case 'authorization': return 'secondary';
      case 'data_access': return 'info';
      case 'system_change': return 'warning';
      case 'threat_detected': return 'error';
      default: return 'default';
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'low': return 'success';
      case 'medium': return 'warning';
      case 'high': return 'error';
      case 'critical': return 'error';
      default: return 'default';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'resolved': return 'success';
      case 'investigating': return 'warning';
      case 'open': return 'error';
      default: return 'default';
    }
  };

  const getComplianceStatusColor = (status: string) => {
    switch (status) {
      case 'compliant': return 'success';
      case 'non_compliant': return 'error';
      case 'pending': return 'warning';
      case 'exempt': return 'info';
      default: return 'default';
    }
  };

  const getRiskLevelColor = (risk: string) => {
    switch (risk) {
      case 'low': return 'success';
      case 'medium': return 'warning';
      case 'high': return 'error';
      default: return 'default';
    }
  };

  const getThreatStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'error';
      case 'mitigated': return 'success';
      case 'false_positive': return 'info';
      default: return 'default';
    }
  };

  const handleViewEvent = (event: SecurityEvent) => {
    setSelectedEvent(event);
    setEventDialogOpen(true);
  };

  const handleRefreshData = () => {
    setSnackbar({
      open: true,
      message: 'Security data refreshed',
      severity: 'success',
    });
  };

  const handleExportData = () => {
    setSnackbar({
      open: true,
      message: 'Security report exported',
      severity: 'success',
    });
  };

  // Chart data
  const eventTrendData = [
    { date: 'Mon', events: 12, critical: 2 },
    { date: 'Tue', events: 8, critical: 1 },
    { date: 'Wed', events: 15, critical: 3 },
    { date: 'Thu', events: 10, critical: 1 },
    { date: 'Fri', events: 6, critical: 0 },
    { date: 'Sat', events: 4, critical: 0 },
    { date: 'Sun', events: 3, critical: 0 },
  ];

  const complianceData = [
    { category: 'GDPR', compliant: 95, nonCompliant: 5 },
    { category: 'CCPA', compliant: 88, nonCompliant: 12 },
    { category: 'HIPAA', compliant: 92, nonCompliant: 8 },
    { category: 'SOX', compliant: 97, nonCompliant: 3 },
    { category: 'PCI DSS', compliant: 90, nonCompliant: 10 },
  ];

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' } }}>
      {/* Header */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Security & Compliance
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Monitor security events, compliance status, and threat intelligence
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
          Refresh Data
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
          startIcon={<AddIcon />}
          onClick={() => router.push('/ai-agent/security/incident')}
        >
          Report Incident
        </Button>
      </Box>

      {/* Charts Section */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Security Events Trend
              </Typography>
              <Box sx={{ height: 300 }}>
                <LineChart
                  dataset={eventTrendData}
                  xAxis={[{ dataKey: 'date', scaleType: 'band' }]}
                  series={[
                    { dataKey: 'events', label: 'Total Events', color: '#2196f3' },
                    { dataKey: 'critical', label: 'Critical Events', color: '#f44336' },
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
                Compliance Overview
              </Typography>
              <Box sx={{ height: 300 }}>
                <BarChart
                  dataset={complianceData}
                  xAxis={[{ dataKey: 'category', scaleType: 'band' }]}
                  series={[
                    { dataKey: 'compliant', label: 'Compliant', color: '#4caf50' },
                    { dataKey: 'nonCompliant', label: 'Non-Compliant', color: '#f44336' },
                  ]}
                  height={300}
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Security Events Table */}
      <Card sx={{ mb: 4 }}>
        <CardContent>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="h6">
              Recent Security Events
            </Typography>
            <Button
              variant="outlined"
              size="small"
              onClick={() => router.push('/ai-agent/security/events')}
            >
              View All
            </Button>
          </Box>
          <Box sx={{ height: 400 }}>
            <DataGrid
              rows={securityEvents}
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

      {/* Compliance and Threats Grid */}
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, lg: 6 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Compliance Checks
              </Typography>
              <Box sx={{ height: 400 }}>
                <DataGrid
                  rows={complianceChecks}
                  columns={complianceColumns}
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
                Threat Intelligence
              </Typography>
              <Box sx={{ height: 400 }}>
                <DataGrid
                  rows={threatIntelligence}
                  columns={threatColumns}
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
          Security Event Details
        </DialogTitle>
        <DialogContent>
          {selectedEvent && (
            <Stack spacing={2} sx={{ mt: 1 }}>
              <Box>
                <Typography variant="subtitle2" color="text.secondary">
                  Event Type
                </Typography>
                <Typography variant="body1">
                  {selectedEvent.eventType.replace('_', ' ')}
                </Typography>
              </Box>
              <Box>
                <Typography variant="subtitle2" color="text.secondary">
                  Description
                </Typography>
                <Typography variant="body1">
                  {selectedEvent.description}
                </Typography>
              </Box>
              <Box>
                <Typography variant="subtitle2" color="text.secondary">
                  Source
                </Typography>
                <Typography variant="body1">
                  {selectedEvent.source}
                </Typography>
              </Box>
              <Box>
                <Typography variant="subtitle2" color="text.secondary">
                  User
                </Typography>
                <Typography variant="body1">
                  {selectedEvent.user}
                </Typography>
              </Box>
              <Box>
                <Typography variant="subtitle2" color="text.secondary">
                  IP Address
                </Typography>
                <Typography variant="body1">
                  {selectedEvent.ipAddress}
                </Typography>
              </Box>
              <Box>
                <Typography variant="subtitle2" color="text.secondary">
                  Status
                </Typography>
                <Chip
                  label={selectedEvent.status}
                  color={getStatusColor(selectedEvent.status)}
                  variant="filled"
                />
              </Box>
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEventDialogOpen(false)}>
            Close
          </Button>
          <Button variant="contained">
            Investigate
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