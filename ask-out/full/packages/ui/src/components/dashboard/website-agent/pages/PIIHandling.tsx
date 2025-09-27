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
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import SecurityIcon from '@mui/icons-material/Security';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorIcon from '@mui/icons-material/Error';
import WarningIcon from '@mui/icons-material/Warning';
import InfoIcon from '@mui/icons-material/Info';
import DownloadIcon from '@mui/icons-material/Download';
import RefreshIcon from '@mui/icons-material/Refresh';
import SearchIcon from '@mui/icons-material/Search';
import { useRouter } from 'next/navigation';
import StatCard from '../components/StatCard';
import { piiData } from './demo-data/piiData';

interface PIIField {
  id: string;
  name: string;
  type: 'email' | 'phone' | 'ssn' | 'credit_card' | 'address' | 'name' | 'date_of_birth' | 'ip_address';
  location: string;
  sensitivity: 'high' | 'medium' | 'low';
  status: 'detected' | 'redacted' | 'masked' | 'encrypted' | 'pending';
  lastScanned: string;
  instances: number;
  compliance: string[];
  redactionRule: string;
}

interface RedactionRule {
  id: string;
  name: string;
  description: string;
  pattern: string;
  replacement: string;
  piiType: string;
  status: 'active' | 'inactive' | 'testing';
  createdAt: string;
  lastModified: string;
  appliedTo: string[];
  priority: number;
}

interface PIICompliance {
  id: string;
  regulation: string;
  status: 'compliant' | 'non_compliant' | 'partial' | 'pending';
  lastAudit: string;
  nextAudit: string;
  violations: number;
  requirements: string[];
  score: number;
}

export default function PIIHandling() {
  const router = useRouter();
  const [piiFields, setPiiFields] = React.useState<PIIField[]>(piiData.fields);
  const [redactionRules, setRedactionRules] = React.useState<RedactionRule[]>(piiData.rules);
  const [compliance, setCompliance] = React.useState<PIICompliance[]>(piiData.compliance);
  const [selectedField, setSelectedField] = React.useState<PIIField | null>(null);
  const [selectedRule, setSelectedRule] = React.useState<RedactionRule | null>(null);
  const [fieldDialogOpen, setFieldDialogOpen] = React.useState(false);
  const [ruleDialogOpen, setRuleDialogOpen] = React.useState(false);
  const [snackbar, setSnackbar] = React.useState<{ open: boolean; message: string; severity: 'success' | 'error' | 'info' }>({
    open: false,
    message: '',
    severity: 'info',
  });

  const piiStats = {
    totalFields: piiFields.length,
    detectedFields: piiFields.filter(f => f.status === 'detected').length,
    redactedFields: piiFields.filter(f => f.status === 'redacted').length,
    totalInstances: piiFields.reduce((sum, field) => sum + field.instances, 0),
    compliantRegulations: compliance.filter(c => c.status === 'compliant').length,
    totalRegulations: compliance.length,
  };

  const stats = [
    {
      title: 'PII Fields',
      value: piiStats.totalFields.toString(),
      trend: 'up',
      trendValue: '+3',
      interval: 'this month',
      data: [12, 14, 16, 18, 20, 22, 25],
    },
    {
      title: 'Detected PII',
      value: piiStats.detectedFields.toString(),
      trend: 'up',
      trendValue: '+2',
      interval: 'this month',
      data: [8, 10, 12, 14, 16, 18, 20],
    },
    {
      title: 'Redacted Fields',
      value: piiStats.redactedFields.toString(),
      trend: 'up',
      trendValue: '+5',
      interval: 'this month',
      data: [5, 7, 9, 11, 13, 15, 18],
    },
    {
      title: 'Compliance Score',
      value: `${Math.round((piiStats.compliantRegulations / piiStats.totalRegulations) * 100)}%`,
      trend: 'up',
      trendValue: '+10%',
      interval: 'this quarter',
      data: [75, 78, 82, 85, 88, 92, 95],
    },
  ] as const;

  const fieldColumns: GridColDef[] = [
    {
      field: 'name',
      headerName: 'Field Name',
      flex: 1,
      minWidth: 200,
      renderCell: (params) => (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Avatar sx={{ width: 32, height: 32, bgcolor: 'primary.main' }}>
            <VisibilityIcon />
          </Avatar>
          <Typography variant="body2" fontWeight="bold">
            {params.value}
          </Typography>
        </Box>
      ),
    },
    {
      field: 'type',
      headerName: 'PII Type',
      width: 120,
      renderCell: (params) => (
        <Chip
          label={params.value.replace('_', ' ').toUpperCase()}
          size="small"
          color={getPiiTypeColor(params.value)}
          variant="outlined"
        />
      ),
    },
    {
      field: 'location',
      headerName: 'Location',
      width: 150,
    },
    {
      field: 'sensitivity',
      headerName: 'Sensitivity',
      width: 120,
      renderCell: (params) => (
        <Chip
          label={params.value}
          size="small"
          color={getSensitivityColor(params.value)}
          variant="filled"
        />
      ),
    },
    {
      field: 'status',
      headerName: 'Status',
      width: 120,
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
      field: 'instances',
      headerName: 'Instances',
      width: 100,
      renderCell: (params) => (
        <Typography variant="body2" fontWeight="bold">
          {params.value}
        </Typography>
      ),
    },
    {
      field: 'lastScanned',
      headerName: 'Last Scanned',
      width: 150,
      renderCell: (params) => new Date(params.value).toLocaleDateString(),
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
            onClick={() => handleViewField(params.row)}
          >
            <EditIcon />
          </IconButton>
          <IconButton
            size="small"
            onClick={() => handleRedactField(params.row)}
          >
            <VisibilityOffIcon />
          </IconButton>
        </Stack>
      ),
    },
  ];

  const ruleColumns: GridColDef[] = [
    {
      field: 'name',
      headerName: 'Rule Name',
      flex: 1,
      minWidth: 200,
    },
    {
      field: 'piiType',
      headerName: 'PII Type',
      width: 120,
      renderCell: (params) => (
        <Chip
          label={params.value.replace('_', ' ').toUpperCase()}
          size="small"
          color="primary"
          variant="outlined"
        />
      ),
    },
    {
      field: 'pattern',
      headerName: 'Pattern',
      width: 200,
      renderCell: (params) => (
        <Typography variant="body2" fontFamily="monospace">
          {params.value}
        </Typography>
      ),
    },
    {
      field: 'replacement',
      headerName: 'Replacement',
      width: 120,
      renderCell: (params) => (
        <Typography variant="body2" fontFamily="monospace">
          {params.value}
        </Typography>
      ),
    },
    {
      field: 'status',
      headerName: 'Status',
      width: 120,
      renderCell: (params) => (
        <Chip
          label={params.value}
          size="small"
          color={getRuleStatusColor(params.value)}
          variant="filled"
        />
      ),
    },
    {
      field: 'priority',
      headerName: 'Priority',
      width: 100,
      renderCell: (params) => (
        <Chip
          label={params.value}
          size="small"
          color={getPriorityColor(params.value)}
          variant="outlined"
        />
      ),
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
            onClick={() => handleViewRule(params.row)}
          >
            <EditIcon />
          </IconButton>
          <IconButton
            size="small"
            onClick={() => handleDeleteRule(params.row)}
          >
            <DeleteIcon />
          </IconButton>
        </Stack>
      ),
    },
  ];

  const complianceColumns: GridColDef[] = [
    {
      field: 'regulation',
      headerName: 'Regulation',
      flex: 1,
      minWidth: 150,
    },
    {
      field: 'status',
      headerName: 'Status',
      width: 120,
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
      field: 'score',
      headerName: 'Score',
      width: 100,
      renderCell: (params) => (
        <Typography variant="body2" fontWeight="bold">
          {params.value}%
        </Typography>
      ),
    },
    {
      field: 'violations',
      headerName: 'Violations',
      width: 100,
      renderCell: (params) => (
        <Chip
          label={params.value}
          size="small"
          color={params.value > 0 ? 'error' : 'success'}
          variant="outlined"
        />
      ),
    },
    {
      field: 'lastAudit',
      headerName: 'Last Audit',
      width: 150,
      renderCell: (params) => new Date(params.value).toLocaleDateString(),
    },
    {
      field: 'nextAudit',
      headerName: 'Next Audit',
      width: 150,
      renderCell: (params) => new Date(params.value).toLocaleDateString(),
    },
  ];

  const getPiiTypeColor = (type: string) => {
    switch (type) {
      case 'email': return 'primary';
      case 'phone': return 'secondary';
      case 'ssn': return 'error';
      case 'credit_card': return 'warning';
      case 'address': return 'info';
      case 'name': return 'success';
      case 'date_of_birth': return 'default';
      case 'ip_address': return 'error';
      default: return 'default';
    }
  };

  const getSensitivityColor = (sensitivity: string) => {
    switch (sensitivity) {
      case 'high': return 'error';
      case 'medium': return 'warning';
      case 'low': return 'success';
      default: return 'default';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'detected': return 'warning';
      case 'redacted': return 'success';
      case 'masked': return 'info';
      case 'encrypted': return 'primary';
      case 'pending': return 'default';
      default: return 'default';
    }
  };

  const getRuleStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'success';
      case 'inactive': return 'error';
      case 'testing': return 'warning';
      default: return 'default';
    }
  };

  const getPriorityColor = (priority: number) => {
    if (priority >= 8) return 'error';
    if (priority >= 5) return 'warning';
    return 'success';
  };

  const getComplianceStatusColor = (status: string) => {
    switch (status) {
      case 'compliant': return 'success';
      case 'non_compliant': return 'error';
      case 'partial': return 'warning';
      case 'pending': return 'default';
      default: return 'default';
    }
  };

  const handleViewField = (field: PIIField) => {
    setSelectedField(field);
    setFieldDialogOpen(true);
  };

  const handleViewRule = (rule: RedactionRule) => {
    setSelectedRule(rule);
    setRuleDialogOpen(true);
  };

  const handleRedactField = (field: PIIField) => {
    setSnackbar({
      open: true,
      message: `PII field ${field.name} redaction initiated`,
      severity: 'success',
    });
  };

  const handleDeleteRule = (rule: RedactionRule) => {
    setSnackbar({
      open: true,
      message: `Redaction rule ${rule.name} deleted`,
      severity: 'success',
    });
  };

  const handleRefreshData = () => {
    setSnackbar({
      open: true,
      message: 'PII data refreshed',
      severity: 'success',
    });
  };

  const handleExportData = () => {
    setSnackbar({
      open: true,
      message: 'PII compliance report exported',
      severity: 'success',
    });
  };

  const handleScanData = () => {
    setSnackbar({
      open: true,
      message: 'PII data scan initiated',
      severity: 'info',
    });
  };

  // Chart data
  const piiTypeDistribution = [
    { type: 'Email', count: piiFields.filter(f => f.type === 'email').length },
    { type: 'Phone', count: piiFields.filter(f => f.type === 'phone').length },
    { type: 'SSN', count: piiFields.filter(f => f.type === 'ssn').length },
    { type: 'Credit Card', count: piiFields.filter(f => f.type === 'credit_card').length },
    { type: 'Address', count: piiFields.filter(f => f.type === 'address').length },
    { type: 'Name', count: piiFields.filter(f => f.type === 'name').length },
  ];

  const piiStatusDistribution = [
    { status: 'Detected', count: piiFields.filter(f => f.status === 'detected').length },
    { status: 'Redacted', count: piiFields.filter(f => f.status === 'redacted').length },
    { status: 'Masked', count: piiFields.filter(f => f.status === 'masked').length },
    { status: 'Encrypted', count: piiFields.filter(f => f.status === 'encrypted').length },
    { status: 'Pending', count: piiFields.filter(f => f.status === 'pending').length },
  ];

  const complianceTrend = [
    { month: 'Jan', score: 75 },
    { month: 'Feb', score: 78 },
    { month: 'Mar', score: 82 },
    { month: 'Apr', score: 85 },
    { month: 'May', score: 88 },
    { month: 'Jun', score: 92 },
  ];

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' } }}>
      {/* Header */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          PII Handling & Privacy
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Discover, protect, and manage personally identifiable information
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
          startIcon={<SearchIcon />}
          onClick={handleScanData}
        >
          Scan for PII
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
          onClick={() => setRuleDialogOpen(true)}
        >
          Create Rule
        </Button>
      </Box>

      {/* Charts Section */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                PII Types Distribution
              </Typography>
              <Box sx={{ height: 300 }}>
                <PieChart
                  series={[
                    {
                      data: [
                        { id: 0, value: 35, label: 'Email', color: '#2196f3' },
                        { id: 1, value: 25, label: 'Phone', color: '#ff9800' },
                        { id: 2, value: 15, label: 'SSN', color: '#f44336' },
                        { id: 3, value: 10, label: 'Credit Card', color: '#4caf50' },
                        { id: 4, value: 10, label: 'Address', color: '#9c27b0' },
                        { id: 5, value: 5, label: 'IP Address', color: '#00bcd4' },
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
                PII Status Distribution
              </Typography>
              <Box sx={{ height: 300 }}>
                <BarChart
                  dataset={piiStatusDistribution}
                  xAxis={[{ dataKey: 'status', scaleType: 'band' }]}
                  series={[
                    { dataKey: 'count', label: 'Fields', color: '#4caf50' },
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
                Compliance Score Trend
              </Typography>
              <Box sx={{ height: 300 }}>
                <LineChart
                  dataset={complianceTrend}
                  xAxis={[{ dataKey: 'month', scaleType: 'band' }]}
                  series={[
                    { dataKey: 'score', label: 'Score %', color: '#ff9800' },
                  ]}
                  height={300}
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* PII Fields Table */}
      <Card sx={{ mb: 4 }}>
        <CardContent>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="h6">
              PII Fields
            </Typography>
            <Button
              variant="outlined"
              size="small"
              onClick={() => router.push('/website-agent/security/pii-fields')}
            >
              View All
            </Button>
          </Box>
          <Box sx={{ height: 400 }}>
            <DataGrid
              rows={piiFields}
              columns={fieldColumns}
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

      {/* Rules and Compliance Grid */}
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, lg: 6 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Redaction Rules
              </Typography>
              <Box sx={{ height: 400 }}>
                <DataGrid
                  rows={redactionRules}
                  columns={ruleColumns}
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
                Compliance Status
              </Typography>
              <Box sx={{ height: 400 }}>
                <DataGrid
                  rows={compliance}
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
      </Grid>

      {/* Field Details Dialog */}
      <Dialog open={fieldDialogOpen} onClose={() => setFieldDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          PII Field Details
        </DialogTitle>
        <DialogContent>
          <Stack spacing={3} sx={{ mt: 1 }}>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  label="Field Name"
                  defaultValue={selectedField?.name || ''}
                  disabled
                />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <FormControl fullWidth>
                  <InputLabel>PII Type</InputLabel>
                  <Select
                    label="PII Type"
                    defaultValue={selectedField?.type || ''}
                    disabled
                  >
                    <MenuItem value="email">Email</MenuItem>
                    <MenuItem value="phone">Phone</MenuItem>
                    <MenuItem value="ssn">SSN</MenuItem>
                    <MenuItem value="credit_card">Credit Card</MenuItem>
                    <MenuItem value="address">Address</MenuItem>
                    <MenuItem value="name">Name</MenuItem>
                    <MenuItem value="date_of_birth">Date of Birth</MenuItem>
                    <MenuItem value="ip_address">IP Address</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  label="Location"
                  defaultValue={selectedField?.location || ''}
                  disabled
                />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  label="Instances Found"
                  defaultValue={selectedField?.instances.toString() || ''}
                  disabled
                />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  multiline
                  rows={3}
                  label="Compliance Requirements"
                  defaultValue={selectedField?.compliance.join(', ') || ''}
                  disabled
                />
              </Grid>
            </Grid>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setFieldDialogOpen(false)}>
            Close
          </Button>
          <Button variant="contained" onClick={() => handleRedactField(selectedField!)}>
            Redact Field
          </Button>
        </DialogActions>
      </Dialog>

      {/* Rule Details Dialog */}
      <Dialog open={ruleDialogOpen} onClose={() => setRuleDialogOpen(false)} maxWidth="lg" fullWidth>
        <DialogTitle>
          {selectedRule ? 'Edit Rule' : 'Create Redaction Rule'}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={3} sx={{ mt: 1 }}>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  label="Rule Name"
                  defaultValue={selectedRule?.name || ''}
                />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <FormControl fullWidth>
                  <InputLabel>PII Type</InputLabel>
                  <Select
                    label="PII Type"
                    defaultValue={selectedRule?.piiType || ''}
                  >
                    <MenuItem value="email">Email</MenuItem>
                    <MenuItem value="phone">Phone</MenuItem>
                    <MenuItem value="ssn">SSN</MenuItem>
                    <MenuItem value="credit_card">Credit Card</MenuItem>
                    <MenuItem value="address">Address</MenuItem>
                    <MenuItem value="name">Name</MenuItem>
                    <MenuItem value="date_of_birth">Date of Birth</MenuItem>
                    <MenuItem value="ip_address">IP Address</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  label="Pattern (Regex)"
                  defaultValue={selectedRule?.pattern || ''}
                  helperText="Regular expression to match PII"
                />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  label="Replacement"
                  defaultValue={selectedRule?.replacement || ''}
                  helperText="Text to replace matched PII"
                />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  label="Priority"
                  type="number"
                  defaultValue={selectedRule?.priority || 5}
                  inputProps={{ min: 1, max: 10 }}
                />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  multiline
                  rows={3}
                  label="Description"
                  defaultValue={selectedRule?.description || ''}
                />
              </Grid>
            </Grid>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRuleDialogOpen(false)}>
            Cancel
          </Button>
          <Button variant="contained">
            {selectedRule ? 'Update' : 'Create'}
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