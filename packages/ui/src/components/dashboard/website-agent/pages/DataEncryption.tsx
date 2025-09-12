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
import LockIcon from '@mui/icons-material/Lock';
import KeyIcon from '@mui/icons-material/Key';
import SecurityIcon from '@mui/icons-material/Security';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorIcon from '@mui/icons-material/Error';
import WarningIcon from '@mui/icons-material/Warning';
import InfoIcon from '@mui/icons-material/Info';
import DownloadIcon from '@mui/icons-material/Download';
import RefreshIcon from '@mui/icons-material/Refresh';
import RotateLeftIcon from '@mui/icons-material/RotateLeft';
import { useRouter } from 'next/navigation';
import StatCard from '../components/StatCard';
import { encryptionData } from './demo-data/encryptionData';

interface EncryptionKey {
  id: string;
  name: string;
  type: 'aes-256' | 'rsa-2048' | 'rsa-4096' | 'ecc-p256' | 'ecc-p384';
  status: 'active' | 'inactive' | 'expired' | 'compromised';
  algorithm: string;
  keySize: number;
  createdAt: string;
  expiresAt: string;
  lastRotated: string;
  usage: string[];
  rotationPolicy: string;
}

interface EncryptionPolicy {
  id: string;
  name: string;
  description: string;
  dataType: 'pii' | 'financial' | 'healthcare' | 'general' | 'sensitive';
  algorithm: string;
  keySize: number;
  status: 'enabled' | 'disabled' | 'pending';
  createdAt: string;
  lastModified: string;
  appliedTo: string[];
}

interface EncryptionStatus {
  id: string;
  dataType: string;
  location: string;
  algorithm: string;
  keySize: number;
  status: 'encrypted' | 'unencrypted' | 'partially_encrypted' | 'error';
  lastEncrypted: string;
  keyUsed: string;
  compliance: string[];
}

export default function DataEncryption() {
  const router = useRouter();
  const [encryptionKeys, setEncryptionKeys] = React.useState<EncryptionKey[]>(encryptionData.keys);
  const [encryptionPolicies, setEncryptionPolicies] = React.useState<EncryptionPolicy[]>(encryptionData.policies);
  const [encryptionStatus, setEncryptionStatus] = React.useState<EncryptionStatus[]>(encryptionData.status);
  const [selectedKey, setSelectedKey] = React.useState<EncryptionKey | null>(null);
  const [selectedPolicy, setSelectedPolicy] = React.useState<EncryptionPolicy | null>(null);
  const [keyDialogOpen, setKeyDialogOpen] = React.useState(false);
  const [policyDialogOpen, setPolicyDialogOpen] = React.useState(false);
  const [snackbar, setSnackbar] = React.useState<{ open: boolean; message: string; severity: 'success' | 'error' | 'info' }>({
    open: false,
    message: '',
    severity: 'info',
  });

  const encryptionStats = {
    totalKeys: encryptionKeys.length,
    activeKeys: encryptionKeys.filter(k => k.status === 'active').length,
    totalPolicies: encryptionPolicies.length,
    enabledPolicies: encryptionPolicies.filter(p => p.status === 'enabled').length,
    encryptedData: encryptionStatus.filter(s => s.status === 'encrypted').length,
    totalDataTypes: encryptionStatus.length,
  };

  const stats = [
    {
      title: 'Encryption Keys',
      value: encryptionStats.totalKeys.toString(),
      trend: 'up',
      trendValue: '+2',
      interval: 'this quarter',
      data: [8, 9, 10, 11, 12, 13, 14],
    },
    {
      title: 'Active Keys',
      value: encryptionStats.activeKeys.toString(),
      trend: 'up',
      trendValue: '+1',
      interval: 'this quarter',
      data: [6, 7, 8, 9, 10, 11, 12],
    },
    {
      title: 'Encryption Policies',
      value: encryptionStats.totalPolicies.toString(),
      trend: 'stable',
      trendValue: '0',
      interval: 'this quarter',
      data: [5, 5, 5, 5, 5, 5, 5],
    },
    {
      title: 'Encrypted Data',
      value: `${Math.round((encryptionStats.encryptedData / encryptionStats.totalDataTypes) * 100)}%`,
      trend: 'up',
      trendValue: '+5%',
      interval: 'this month',
      data: [85, 87, 89, 91, 93, 95, 97],
    },
  ] as const;

  const keyColumns: GridColDef[] = [
    {
      field: 'name',
      headerName: 'Key Name',
      flex: 1,
      minWidth: 200,
      renderCell: (params) => (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Avatar sx={{ width: 32, height: 32, bgcolor: 'primary.main' }}>
            <KeyIcon />
          </Avatar>
          <Typography variant="body2" fontWeight="bold">
            {params.value}
          </Typography>
        </Box>
      ),
    },
    {
      field: 'type',
      headerName: 'Type',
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
      field: 'keySize',
      headerName: 'Key Size',
      width: 100,
      renderCell: (params) => `${params.value} bits`,
    },
    {
      field: 'status',
      headerName: 'Status',
      width: 120,
      renderCell: (params) => (
        <Chip
          label={params.value}
          size="small"
          color={getKeyStatusColor(params.value)}
          variant="filled"
        />
      ),
    },
    {
      field: 'lastRotated',
      headerName: 'Last Rotated',
      width: 150,
      renderCell: (params) => new Date(params.value).toLocaleDateString(),
    },
    {
      field: 'expiresAt',
      headerName: 'Expires',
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
            onClick={() => handleViewKey(params.row)}
          >
            <EditIcon />
          </IconButton>
          <IconButton
            size="small"
            onClick={() => handleRotateKey(params.row)}
          >
            <RotateLeftIcon />
          </IconButton>
        </Stack>
      ),
    },
  ];

  const policyColumns: GridColDef[] = [
    {
      field: 'name',
      headerName: 'Policy Name',
      flex: 1,
      minWidth: 200,
    },
    {
      field: 'dataType',
      headerName: 'Data Type',
      width: 120,
      renderCell: (params) => (
        <Chip
          label={params.value.toUpperCase()}
          size="small"
          color={getDataTypeColor(params.value)}
          variant="outlined"
        />
      ),
    },
    {
      field: 'algorithm',
      headerName: 'Algorithm',
      width: 120,
    },
    {
      field: 'keySize',
      headerName: 'Key Size',
      width: 100,
      renderCell: (params) => `${params.value} bits`,
    },
    {
      field: 'status',
      headerName: 'Status',
      width: 120,
      renderCell: (params) => (
        <Chip
          label={params.value}
          size="small"
          color={getPolicyStatusColor(params.value)}
          variant="filled"
        />
      ),
    },
    {
      field: 'appliedTo',
      headerName: 'Applied To',
      width: 150,
      renderCell: (params) => (
        <Typography variant="body2">
          {params.value.length} systems
        </Typography>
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
            onClick={() => handleViewPolicy(params.row)}
          >
            <EditIcon />
          </IconButton>
          <IconButton
            size="small"
            onClick={() => handleDeletePolicy(params.row)}
          >
            <DeleteIcon />
          </IconButton>
        </Stack>
      ),
    },
  ];

  const statusColumns: GridColDef[] = [
    {
      field: 'dataType',
      headerName: 'Data Type',
      flex: 1,
      minWidth: 150,
    },
    {
      field: 'location',
      headerName: 'Location',
      width: 150,
    },
    {
      field: 'algorithm',
      headerName: 'Algorithm',
      width: 120,
    },
    {
      field: 'keySize',
      headerName: 'Key Size',
      width: 100,
      renderCell: (params) => `${params.value} bits`,
    },
    {
      field: 'status',
      headerName: 'Status',
      width: 150,
      renderCell: (params) => (
        <Chip
          label={params.value.replace('_', ' ')}
          size="small"
          color={getEncryptionStatusColor(params.value)}
          variant="filled"
        />
      ),
    },
    {
      field: 'lastEncrypted',
      headerName: 'Last Encrypted',
      width: 150,
      renderCell: (params) => new Date(params.value).toLocaleDateString(),
    },
    {
      field: 'compliance',
      headerName: 'Compliance',
      width: 150,
      renderCell: (params) => (
        <Stack direction="row" spacing={0.5}>
          {params.value.map((comp: string) => (
            <Chip
              key={comp}
              label={comp}
              size="small"
              variant="outlined"
            />
          ))}
        </Stack>
      ),
    },
  ];

  const getKeyStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'success';
      case 'inactive': return 'default';
      case 'expired': return 'error';
      case 'compromised': return 'error';
      default: return 'default';
    }
  };

  const getDataTypeColor = (dataType: string) => {
    switch (dataType) {
      case 'pii': return 'error';
      case 'financial': return 'warning';
      case 'healthcare': return 'info';
      case 'sensitive': return 'secondary';
      case 'general': return 'primary';
      default: return 'default';
    }
  };

  const getPolicyStatusColor = (status: string) => {
    switch (status) {
      case 'enabled': return 'success';
      case 'disabled': return 'error';
      case 'pending': return 'warning';
      default: return 'default';
    }
  };

  const getEncryptionStatusColor = (status: string) => {
    switch (status) {
      case 'encrypted': return 'success';
      case 'unencrypted': return 'error';
      case 'partially_encrypted': return 'warning';
      case 'error': return 'error';
      default: return 'default';
    }
  };

  const handleViewKey = (key: EncryptionKey) => {
    setSelectedKey(key);
    setKeyDialogOpen(true);
  };

  const handleViewPolicy = (policy: EncryptionPolicy) => {
    setSelectedPolicy(policy);
    setPolicyDialogOpen(true);
  };

  const handleRotateKey = (key: EncryptionKey) => {
    setSnackbar({
      open: true,
      message: `Key ${key.name} rotation initiated`,
      severity: 'success',
    });
  };

  const handleDeletePolicy = (policy: EncryptionPolicy) => {
    setSnackbar({
      open: true,
      message: `Policy ${policy.name} deleted`,
      severity: 'success',
    });
  };

  const handleRefreshData = () => {
    setSnackbar({
      open: true,
      message: 'Encryption data refreshed',
      severity: 'success',
    });
  };

  const handleExportData = () => {
    setSnackbar({
      open: true,
      message: 'Encryption report exported',
      severity: 'success',
    });
  };

  // Chart data
  const keyTypeDistribution = [
    { type: 'AES-256', count: encryptionKeys.filter(k => k.type === 'aes-256').length },
    { type: 'RSA-2048', count: encryptionKeys.filter(k => k.type === 'rsa-2048').length },
    { type: 'RSA-4096', count: encryptionKeys.filter(k => k.type === 'rsa-4096').length },
    { type: 'ECC-P256', count: encryptionKeys.filter(k => k.type === 'ecc-p256').length },
    { type: 'ECC-P384', count: encryptionKeys.filter(k => k.type === 'ecc-p384').length },
  ];

  const encryptionStatusDistribution = [
    { status: 'Encrypted', count: encryptionStatus.filter(s => s.status === 'encrypted').length },
    { status: 'Unencrypted', count: encryptionStatus.filter(s => s.status === 'unencrypted').length },
    { status: 'Partially Encrypted', count: encryptionStatus.filter(s => s.status === 'partially_encrypted').length },
    { status: 'Error', count: encryptionStatus.filter(s => s.status === 'error').length },
  ];

  const keyRotationTrend = [
    { month: 'Jan', rotations: 2 },
    { month: 'Feb', rotations: 1 },
    { month: 'Mar', rotations: 3 },
    { month: 'Apr', rotations: 2 },
    { month: 'May', rotations: 4 },
    { month: 'Jun', rotations: 1 },
  ];

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' } }}>
      {/* Header */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Data Encryption
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Manage encryption keys, policies, and monitor encryption status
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
          onClick={() => setKeyDialogOpen(true)}
        >
          Generate Key
        </Button>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => setPolicyDialogOpen(true)}
        >
          Create Policy
        </Button>
      </Box>

      {/* Charts Section */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Key Types Distribution
              </Typography>
              <Box sx={{ height: 300 }}>
                <PieChart
                  series={[
                    {
                      data: [
                        { id: 0, value: 45, label: 'AES-256', color: '#2196f3' },
                        { id: 1, value: 25, label: 'RSA-2048', color: '#ff9800' },
                        { id: 2, value: 15, label: 'RSA-4096', color: '#f44336' },
                        { id: 3, value: 10, label: 'ECC-P256', color: '#4caf50' },
                        { id: 4, value: 5, label: 'ECC-P384', color: '#9c27b0' },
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
                Encryption Status
              </Typography>
              <Box sx={{ height: 300 }}>
                <BarChart
                  dataset={encryptionStatusDistribution}
                  xAxis={[{ dataKey: 'status', scaleType: 'band' }]}
                  series={[
                    { dataKey: 'count', label: 'Data Types', color: '#4caf50' },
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
                Key Rotation Trend
              </Typography>
              <Box sx={{ height: 300 }}>
                <LineChart
                  dataset={keyRotationTrend}
                  xAxis={[{ dataKey: 'month', scaleType: 'band' }]}
                  series={[
                    { dataKey: 'rotations', label: 'Rotations', color: '#ff9800' },
                  ]}
                  height={300}
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Encryption Keys Table */}
      <Card sx={{ mb: 4 }}>
        <CardContent>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="h6">
              Encryption Keys
            </Typography>
            <Button
              variant="outlined"
              size="small"
              onClick={() => router.push('/website-agent/security/keys')}
            >
              View All
            </Button>
          </Box>
          <Box sx={{ height: 400 }}>
            <DataGrid
              rows={encryptionKeys}
              columns={keyColumns}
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

      {/* Policies and Status Grid */}
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, lg: 6 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Encryption Policies
              </Typography>
              <Box sx={{ height: 400 }}>
                <DataGrid
                  rows={encryptionPolicies}
                  columns={policyColumns}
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
                Encryption Status
              </Typography>
              <Box sx={{ height: 400 }}>
                <DataGrid
                  rows={encryptionStatus}
                  columns={statusColumns}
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

      {/* Key Details Dialog */}
      <Dialog open={keyDialogOpen} onClose={() => setKeyDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          {selectedKey ? 'Edit Key' : 'Generate New Key'}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={3} sx={{ mt: 1 }}>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  label="Key Name"
                  defaultValue={selectedKey?.name || ''}
                />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <FormControl fullWidth>
                  <InputLabel>Key Type</InputLabel>
                  <Select
                    label="Key Type"
                    defaultValue={selectedKey?.type || 'aes-256'}
                  >
                    <MenuItem value="aes-256">AES-256</MenuItem>
                    <MenuItem value="rsa-2048">RSA-2048</MenuItem>
                    <MenuItem value="rsa-4096">RSA-4096</MenuItem>
                    <MenuItem value="ecc-p256">ECC-P256</MenuItem>
                    <MenuItem value="ecc-p384">ECC-P384</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  label="Rotation Policy"
                  defaultValue={selectedKey?.rotationPolicy || '90 days'}
                />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  label="Usage"
                  defaultValue={selectedKey?.usage.join(', ') || ''}
                />
              </Grid>
            </Grid>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setKeyDialogOpen(false)}>
            Cancel
          </Button>
          <Button variant="contained">
            {selectedKey ? 'Update' : 'Generate'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Policy Details Dialog */}
      <Dialog open={policyDialogOpen} onClose={() => setPolicyDialogOpen(false)} maxWidth="lg" fullWidth>
        <DialogTitle>
          {selectedPolicy ? 'Edit Policy' : 'Create Policy'}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={3} sx={{ mt: 1 }}>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  label="Policy Name"
                  defaultValue={selectedPolicy?.name || ''}
                />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <FormControl fullWidth>
                  <InputLabel>Data Type</InputLabel>
                  <Select
                    label="Data Type"
                    defaultValue={selectedPolicy?.dataType || 'general'}
                  >
                    <MenuItem value="pii">PII</MenuItem>
                    <MenuItem value="financial">Financial</MenuItem>
                    <MenuItem value="healthcare">Healthcare</MenuItem>
                    <MenuItem value="sensitive">Sensitive</MenuItem>
                    <MenuItem value="general">General</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  label="Algorithm"
                  defaultValue={selectedPolicy?.algorithm || 'AES-256-GCM'}
                />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  label="Key Size (bits)"
                  type="number"
                  defaultValue={selectedPolicy?.keySize || 256}
                />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  multiline
                  rows={3}
                  label="Description"
                  defaultValue={selectedPolicy?.description || ''}
                />
              </Grid>
            </Grid>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPolicyDialogOpen(false)}>
            Cancel
          </Button>
          <Button variant="contained">
            {selectedPolicy ? 'Update' : 'Create'}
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