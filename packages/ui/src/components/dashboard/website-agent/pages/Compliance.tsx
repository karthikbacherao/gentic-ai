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
import AssessmentIcon from '@mui/icons-material/Assessment';
import GavelIcon from '@mui/icons-material/Gavel';
import SecurityIcon from '@mui/icons-material/Security';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorIcon from '@mui/icons-material/Error';
import WarningIcon from '@mui/icons-material/Warning';
import InfoIcon from '@mui/icons-material/Info';
import DownloadIcon from '@mui/icons-material/Download';
import RefreshIcon from '@mui/icons-material/Refresh';
import ScheduleIcon from '@mui/icons-material/Schedule';
import { useRouter } from 'next/navigation';
import StatCard from '../components/StatCard';
import { complianceData } from './demo-data/complianceData';

interface ComplianceFramework {
  id: string;
  name: string;
  category: 'gdpr' | 'ccpa' | 'hipaa' | 'sox' | 'pci_dss' | 'iso_27001' | 'nist';
  status: 'compliant' | 'non_compliant' | 'in_progress' | 'not_applicable';
  overallScore: number;
  lastAssessment: string;
  nextAssessment: string;
  requirements: ComplianceRequirement[];
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  responsibleTeam: string;
  budget: number;
}

interface ComplianceRequirement {
  id: string;
  name: string;
  description: string;
  status: 'compliant' | 'non_compliant' | 'in_progress' | 'not_applicable';
  priority: 'low' | 'medium' | 'high' | 'critical';
  dueDate: string;
  assignedTo: string;
  evidence: string[];
  notes: string;
}

interface AuditLog {
  id: string;
  timestamp: string;
  action: string;
  user: string;
  resource: string;
  details: string;
  ipAddress: string;
  complianceImpact: 'gdpr' | 'ccpa' | 'hipaa' | 'sox' | 'pci_dss' | 'none';
  severity: 'low' | 'medium' | 'high' | 'critical';
}

export default function Compliance() {
  const router = useRouter();
  const [frameworks, setFrameworks] = React.useState<ComplianceFramework[]>(complianceData.frameworks);
  const [auditLogs, setAuditLogs] = React.useState<AuditLog[]>(complianceData.auditLogs);
  const [selectedFramework, setSelectedFramework] = React.useState<ComplianceFramework | null>(null);
  const [frameworkDialogOpen, setFrameworkDialogOpen] = React.useState(false);
  const [snackbar, setSnackbar] = React.useState<{ open: boolean; message: string; severity: 'success' | 'error' | 'info' }>({
    open: false,
    message: '',
    severity: 'info',
  });

  const complianceStats = {
    totalFrameworks: frameworks.length,
    compliantFrameworks: frameworks.filter(f => f.status === 'compliant').length,
    averageScore: Math.round(frameworks.reduce((acc, f) => acc + f.overallScore, 0) / frameworks.length),
    upcomingAssessments: frameworks.filter(f => new Date(f.nextAssessment) <= new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)).length,
  };

  const stats = [
    {
      title: 'Compliance Frameworks',
      value: complianceStats.totalFrameworks.toString(),
      trend: 'up',
      trendValue: '+1',
      interval: 'this quarter',
      data: [5, 6, 7, 8],
    },
    {
      title: 'Compliant Frameworks',
      value: complianceStats.compliantFrameworks.toString(),
      trend: 'up',
      trendValue: '+2',
      interval: 'this quarter',
      data: [3, 4, 5, 6],
    },
    {
      title: 'Average Score',
      value: `${complianceStats.averageScore}%`,
      trend: 'up',
      trendValue: '+5%',
      interval: 'this quarter',
      data: [75, 78, 82, 87],
    },
    {
      title: 'Upcoming Assessments',
      value: complianceStats.upcomingAssessments.toString(),
      trend: 'down',
      trendValue: '-1',
      interval: 'next 30 days',
      data: [4, 3, 2, 1],
    },
  ] as const;

  const frameworkColumns: GridColDef[] = [
    {
      field: 'name',
      headerName: 'Framework',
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
      field: 'overallScore',
      headerName: 'Score',
      width: 100,
      renderCell: (params) => (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Typography variant="body2" fontWeight="bold">
            {params.value}%
          </Typography>
          <Box
            sx={{
              width: 40,
              height: 4,
              borderRadius: 2,
              bgcolor: getScoreColor(params.value),
            }}
          />
        </Box>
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
      field: 'nextAssessment',
      headerName: 'Next Assessment',
      width: 150,
      renderCell: (params) => new Date(params.value).toLocaleDateString(),
    },
    {
      field: 'responsibleTeam',
      headerName: 'Team',
      width: 150,
    },
    {
      field: 'actions',
      headerName: 'Actions',
      width: 120,
      sortable: false,
      renderCell: (params) => (
        <Stack direction="row" spacing={1}>
          <IconButton
            size="small"
            onClick={() => handleViewFramework(params.row)}
          >
            <AssessmentIcon />
          </IconButton>
          <IconButton
            size="small"
            onClick={() => handleEditFramework(params.row)}
          >
            <EditIcon />
          </IconButton>
        </Stack>
      ),
    },
  ];

  const auditColumns: GridColDef[] = [
    {
      field: 'timestamp',
      headerName: 'Timestamp',
      width: 180,
      renderCell: (params) => new Date(params.value).toLocaleString(),
    },
    {
      field: 'action',
      headerName: 'Action',
      width: 150,
    },
    {
      field: 'user',
      headerName: 'User',
      width: 150,
    },
    {
      field: 'resource',
      headerName: 'Resource',
      width: 150,
    },
    {
      field: 'complianceImpact',
      headerName: 'Compliance Impact',
      width: 150,
      renderCell: (params) => (
        <Chip
          label={params.value.toUpperCase()}
          size="small"
          color={params.value === 'none' ? 'default' : 'warning'}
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
  ];

  const getComplianceStatusColor = (status: string) => {
    switch (status) {
      case 'compliant': return 'success';
      case 'non_compliant': return 'error';
      case 'in_progress': return 'warning';
      case 'not_applicable': return 'info';
      default: return 'default';
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 90) return '#4caf50';
    if (score >= 75) return '#ff9800';
    return '#f44336';
  };

  const getRiskLevelColor = (risk: string) => {
    switch (risk) {
      case 'low': return 'success';
      case 'medium': return 'warning';
      case 'high': return 'error';
      case 'critical': return 'error';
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

  const handleViewFramework = (framework: ComplianceFramework) => {
    setSelectedFramework(framework);
    setFrameworkDialogOpen(true);
  };

  const handleEditFramework = (framework: ComplianceFramework) => {
    router.push(`/website-agent/compliance/framework/${framework.id}`);
  };

  const handleRefreshData = () => {
    setSnackbar({
      open: true,
      message: 'Compliance data refreshed',
      severity: 'success',
    });
  };

  const handleExportReport = () => {
    setSnackbar({
      open: true,
      message: 'Compliance report exported',
      severity: 'success',
    });
  };

  // Chart data
  const frameworkScores = frameworks.map(f => ({
    framework: f.name,
    score: f.overallScore,
    status: f.status,
  }));

  const complianceTrends = [
    { month: 'Jan', gdpr: 85, ccpa: 78, hipaa: 92, sox: 88 },
    { month: 'Feb', gdpr: 87, ccpa: 82, hipaa: 94, sox: 90 },
    { month: 'Mar', gdpr: 89, ccpa: 85, hipaa: 95, sox: 92 },
    { month: 'Apr', gdpr: 91, ccpa: 88, hipaa: 96, sox: 94 },
  ];

  const riskDistribution = [
    { risk: 'Low', count: frameworks.filter(f => f.riskLevel === 'low').length },
    { risk: 'Medium', count: frameworks.filter(f => f.riskLevel === 'medium').length },
    { risk: 'High', count: frameworks.filter(f => f.riskLevel === 'high').length },
    { risk: 'Critical', count: frameworks.filter(f => f.riskLevel === 'critical').length },
  ];

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' } }}>
      {/* Header */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Compliance Management
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Monitor and manage compliance frameworks, requirements, and audit trails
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
          onClick={handleExportReport}
        >
          Export Report
        </Button>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => router.push('/website-agent/compliance/framework/new')}
        >
          Add Framework
        </Button>
        <Button
          variant="contained"
          startIcon={<ScheduleIcon />}
          onClick={() => router.push('/website-agent/compliance/assessments')}
        >
          Schedule Assessment
        </Button>
      </Box>

      {/* Charts Section */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Compliance Score Trends
              </Typography>
              <Box sx={{ height: 300 }}>
                <LineChart
                  dataset={complianceTrends}
                  xAxis={[{ dataKey: 'month', scaleType: 'band' }]}
                  series={[
                    { dataKey: 'gdpr', label: 'GDPR', color: '#2196f3' },
                    { dataKey: 'ccpa', label: 'CCPA', color: '#ff9800' },
                    { dataKey: 'hipaa', label: 'HIPAA', color: '#4caf50' },
                    { dataKey: 'sox', label: 'SOX', color: '#9c27b0' },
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
                Risk Distribution
              </Typography>
              <Box sx={{ height: 300 }}>
                <PieChart
                  series={[
                    {
                      data: [
                        { id: 0, value: 45, label: 'Low Risk', color: '#4caf50' },
                        { id: 1, value: 30, label: 'Medium Risk', color: '#ff9800' },
                        { id: 2, value: 20, label: 'High Risk', color: '#f44336' },
                        { id: 3, value: 5, label: 'Critical Risk', color: '#d32f2f' },
                      ],
                    },
                  ]}
                  height={300}
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Frameworks Table */}
      <Card sx={{ mb: 4 }}>
        <CardContent>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="h6">
              Compliance Frameworks
            </Typography>
            <Button
              variant="outlined"
              size="small"
              onClick={() => router.push('/website-agent/compliance/frameworks')}
            >
              View All
            </Button>
          </Box>
          <Box sx={{ height: 500 }}>
            <DataGrid
              rows={frameworks}
              columns={frameworkColumns}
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
          </Box>
        </CardContent>
      </Card>

      {/* Audit Logs */}
      <Card>
        <CardContent>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="h6">
              Recent Audit Logs
            </Typography>
            <Button
              variant="outlined"
              size="small"
              onClick={() => router.push('/website-agent/compliance/audit-logs')}
            >
              View All
            </Button>
          </Box>
          <Box sx={{ height: 400 }}>
            <DataGrid
              rows={auditLogs}
              columns={auditColumns}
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
          </Box>
        </CardContent>
      </Card>

      {/* Framework Details Dialog */}
      <Dialog open={frameworkDialogOpen} onClose={() => setFrameworkDialogOpen(false)} maxWidth="lg" fullWidth>
        <DialogTitle>
          Framework Details: {selectedFramework?.name}
        </DialogTitle>
        <DialogContent>
          {selectedFramework && (
            <Stack spacing={3} sx={{ mt: 1 }}>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, md: 6 }}>
                  <Typography variant="subtitle2" color="text.secondary">
                    Category
                  </Typography>
                  <Typography variant="body1">
                    {selectedFramework.category.toUpperCase()}
                  </Typography>
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <Typography variant="subtitle2" color="text.secondary">
                    Status
                  </Typography>
                  <Chip
                    label={selectedFramework.status.replace('_', ' ')}
                    color={getComplianceStatusColor(selectedFramework.status)}
                    variant="filled"
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <Typography variant="subtitle2" color="text.secondary">
                    Overall Score
                  </Typography>
                  <Typography variant="h6" color={getScoreColor(selectedFramework.overallScore)}>
                    {selectedFramework.overallScore}%
                  </Typography>
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <Typography variant="subtitle2" color="text.secondary">
                    Risk Level
                  </Typography>
                  <Chip
                    label={selectedFramework.riskLevel}
                    color={getRiskLevelColor(selectedFramework.riskLevel)}
                    variant="outlined"
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <Typography variant="subtitle2" color="text.secondary">
                    Responsible Team
                  </Typography>
                  <Typography variant="body1">
                    {selectedFramework.responsibleTeam}
                  </Typography>
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <Typography variant="subtitle2" color="text.secondary">
                    Budget
                  </Typography>
                  <Typography variant="body1">
                    ${selectedFramework.budget.toLocaleString()}
                  </Typography>
                </Grid>
              </Grid>
              
              <Divider />
              
              <Box>
                <Typography variant="h6" gutterBottom>
                  Requirements ({selectedFramework.requirements.length})
                </Typography>
                <Stack spacing={2}>
                  {selectedFramework.requirements.slice(0, 5).map((req) => (
                    <Card key={req.id} variant="outlined">
                      <CardContent>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                          <Box sx={{ flex: 1 }}>
                            <Typography variant="subtitle1" fontWeight="bold">
                              {req.name}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              {req.description}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              Due: {new Date(req.dueDate).toLocaleDateString()}
                            </Typography>
                          </Box>
                          <Chip
                            label={req.status.replace('_', ' ')}
                            color={getComplianceStatusColor(req.status)}
                            size="small"
                          />
                        </Box>
                      </CardContent>
                    </Card>
                  ))}
                </Stack>
              </Box>
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setFrameworkDialogOpen(false)}>
            Close
          </Button>
          <Button variant="contained" onClick={() => handleEditFramework(selectedFramework!)}>
            Edit Framework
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