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
import TextField from '@mui/material/TextField';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Paper from '@mui/material/Paper';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import FormControlLabel from '@mui/material/FormControlLabel';
import Checkbox from '@mui/material/Checkbox';
import Switch from '@mui/material/Switch';
import LinearProgress from '@mui/material/LinearProgress';
import Alert from '@mui/material/Alert';
import Snackbar from '@mui/material/Snackbar';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import RefreshIcon from '@mui/icons-material/Refresh';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import PauseIcon from '@mui/icons-material/Pause';
import ErrorIcon from '@mui/icons-material/Error';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import SyncIcon from '@mui/icons-material/Sync';
import SecurityIcon from '@mui/icons-material/Security';
import { useWebsiteAgentContext } from '../context/WebsiteAgentContext';
import StatCard from '../components/StatCard';
import { dataConnectorStats, dataConnectors, connectorTypes, DataConnector } from './demo-data/dataConnectorsData';

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'connected':
      return <CheckCircleIcon color="success" />;
    case 'syncing':
      return <SyncIcon color="primary" />;
    case 'error':
      return <ErrorIcon color="error" />;
    case 'disconnected':
      return <PauseIcon color="disabled" />;
    default:
      return <CheckCircleIcon />;
  }
};

const getStatusColor = (status: string) => {
  switch (status) {
    case 'connected':
      return 'success';
    case 'syncing':
      return 'primary';
    case 'error':
      return 'error';
    case 'disconnected':
      return 'default';
    default:
      return 'default';
  }
};

const getTypeIcon = (type: string) => {
  switch (type) {
    case 'crm':
      return '👥';
    case 'database':
      return '🗄️';
    case 'api':
      return '🔌';
    case 'email':
      return '📧';
    case 'calendar':
      return '📅';
    case 'chat':
      return '💬';
    case 'analytics':
      return '📊';
    case 'ecommerce':
      return '🛒';
    default:
      return '🔌';
  }
};

const getCredentialStatusColor = (status: string) => {
  switch (status) {
    case 'valid':
      return 'success';
    case 'expired':
      return 'warning';
    case 'invalid':
      return 'error';
    default:
      return 'default';
  }
};

export default function DataConnectors() {
  const { setSelectedPage } = useWebsiteAgentContext();
  const [addDialogOpen, setAddDialogOpen] = React.useState(false);
  const [editDialogOpen, setEditDialogOpen] = React.useState(false);
  const [selectedConnector, setSelectedConnector] = React.useState<DataConnector | null>(null);
  const [selectedAgents, setSelectedAgents] = React.useState<string[]>([]);
  const [selectedDataTypes, setSelectedDataTypes] = React.useState<string[]>([]);
  const [snackbar, setSnackbar] = React.useState<{ open: boolean; message: string; severity: 'success' | 'error' | 'info' }>({
    open: false,
    message: '',
    severity: 'info',
  });

  const handleAddConnector = () => {
    setAddDialogOpen(true);
  };

  const handleEditConnector = (connector: DataConnector) => {
    setSelectedConnector(connector);
    setEditDialogOpen(true);
  };

  const handleDeleteConnector = (connector: DataConnector) => {
    setSnackbar({
      open: true,
      message: `Connector "${connector.name}" removed`,
      severity: 'success',
    });
  };

  const handleSyncConnector = (connector: DataConnector) => {
    setSnackbar({
      open: true,
      message: `Syncing "${connector.name}"...`,
      severity: 'info',
    });
  };

  const handleToggleConnector = (connector: DataConnector) => {
    const newStatus = connector.status === 'connected' ? 'disconnected' : 'connected';
    setSnackbar({
      open: true,
      message: `Connector "${connector.name}" ${newStatus === 'connected' ? 'connected' : 'disconnected'}`,
      severity: 'success',
    });
  };

  const handleTestConnection = (connector: DataConnector) => {
    setSnackbar({
      open: true,
      message: `Testing connection to "${connector.name}"...`,
      severity: 'info',
    });
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const formatNumber = (num: number) => {
    return num.toLocaleString();
  };

  const stats = [
    {
      title: 'Total Connectors',
      value: dataConnectorStats.totalConnectors.toString(),
      trend: 'up',
      trendValue: '+2',
      interval: 'this month',
      data: [10, 11, 12, 12, 12, 12, 12],
    },
    {
      title: 'Active Connectors',
      value: dataConnectorStats.activeConnectors.toString(),
      trend: 'up',
      trendValue: '+1',
      interval: 'this month',
      data: [9, 9, 10, 10, 10, 10, 10],
    },
    {
      title: 'Total Records',
      value: formatNumber(dataConnectorStats.totalRecords),
      trend: 'up',
      trendValue: '+2,340',
      interval: 'this month',
      data: [43000, 43500, 44000, 44500, 45000, 45300, 45678],
    },
    {
      title: 'Sync Errors',
      value: dataConnectorStats.syncErrors.toString(),
      trend: 'down',
      trendValue: '-2',
      interval: 'this week',
      data: [3, 2, 1, 1, 1, 1, 1],
    },
  ] as const;

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' } }}>
      {/* Header */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Data Connectors
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Connect and manage external data sources and APIs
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

      {/* Controls */}
      <Box sx={{ mb: 3, display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleAddConnector}
        >
          Add Connector
        </Button>
        
        <Button
          variant="outlined"
          startIcon={<RefreshIcon />}
          onClick={() => setSnackbar({ open: true, message: 'Refreshing all connectors...', severity: 'info' })}
        >
          Refresh All
        </Button>

        <Typography variant="body2" color="text.secondary" sx={{ ml: 'auto' }}>
          Last sync: {formatDate(dataConnectorStats.lastSync)}
        </Typography>
      </Box>

      {/* Connectors Table */}
      <TableContainer component={Paper} sx={{ mb: 3 }}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Connector</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Records</TableCell>
              <TableCell>Last Sync</TableCell>
              <TableCell>Next Sync</TableCell>
              <TableCell>Frequency</TableCell>
              <TableCell>Credentials</TableCell>
              <TableCell>Connected Agents</TableCell>
              <TableCell>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {dataConnectors.map((connector) => (
              <TableRow key={connector.id} hover>
                <TableCell>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Typography variant="h6" component="span">
                      {getTypeIcon(connector.type)}
                    </Typography>
                    <Box>
                      <Typography variant="subtitle2" gutterBottom>
                        {connector.name}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {connector.provider} • {connector.type}
                      </Typography>
                    </Box>
                  </Box>
                </TableCell>
                <TableCell>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    {getStatusIcon(connector.status)}
                    <Chip
                      label={connector.status}
                      size="small"
                      color={getStatusColor(connector.status)}
                      variant="outlined"
                    />
                  </Box>
                  {connector.status === 'syncing' && connector.syncProgress && (
                    <Box sx={{ mt: 1 }}>
                      <LinearProgress
                        variant="determinate"
                        value={connector.syncProgress}
                      />
                      <Typography variant="caption" color="text.secondary">
                        {connector.syncProgress}%
                      </Typography>
                    </Box>
                  )}
                  {connector.status === 'error' && connector.errorMessage && (
                    <Typography variant="caption" color="error" display="block">
                      {connector.errorMessage}
                    </Typography>
                  )}
                </TableCell>
                <TableCell>
                  <Typography variant="body2">
                    {formatNumber(connector.recordCount)}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {connector.dataTypes.length} types
                  </Typography>
                </TableCell>
                <TableCell>
                  <Typography variant="body2">
                    {formatDate(connector.lastSync)}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Typography variant="body2">
                    {formatDate(connector.nextSync)}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Chip
                    label={connector.syncFrequency}
                    size="small"
                    variant="outlined"
                  />
                </TableCell>
                <TableCell>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                    <Chip
                      label={connector.credentials.type}
                      size="small"
                      variant="outlined"
                    />
                    <Chip
                      label={connector.credentials.status}
                      size="small"
                      color={getCredentialStatusColor(connector.credentials.status)}
                      variant="outlined"
                    />
                  </Box>
                </TableCell>
                <TableCell>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                    {connector.connectedAgents.slice(0, 2).map((agent, index) => (
                      <Chip
                        key={index}
                        label={agent}
                        size="small"
                        variant="outlined"
                        color="primary"
                      />
                    ))}
                    {connector.connectedAgents.length > 2 && (
                      <Chip
                        label={`+${connector.connectedAgents.length - 2} more`}
                        size="small"
                        variant="outlined"
                      />
                    )}
                  </Box>
                </TableCell>
                <TableCell>
                  <Box sx={{ display: 'flex', gap: 0.5 }}>
                    <Tooltip title="Test connection">
                      <IconButton
                        size="small"
                        onClick={() => handleTestConnection(connector)}
                      >
                        <SecurityIcon />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Edit connector">
                      <IconButton
                        size="small"
                        onClick={() => handleEditConnector(connector)}
                      >
                        <EditIcon />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title={connector.status === 'connected' ? 'Disconnect' : 'Connect'}>
                      <IconButton
                        size="small"
                        onClick={() => handleToggleConnector(connector)}
                        color={connector.status === 'connected' ? 'warning' : 'success'}
                      >
                        {connector.status === 'connected' ? <PauseIcon /> : <PlayArrowIcon />}
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Sync now">
                      <IconButton
                        size="small"
                        onClick={() => handleSyncConnector(connector)}
                        disabled={connector.status === 'syncing'}
                      >
                        <RefreshIcon />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Delete connector">
                      <IconButton
                        size="small"
                        onClick={() => handleDeleteConnector(connector)}
                        color="error"
                      >
                        <DeleteIcon />
                      </IconButton>
                    </Tooltip>
                  </Box>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Add Connector Dialog */}
      <Dialog open={addDialogOpen} onClose={() => setAddDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Add Data Connector</DialogTitle>
        <DialogContent>
          <Grid container spacing={3} sx={{ mt: 1 }}>
            <Grid xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Connector Type</InputLabel>
                <Select label="Connector Type" defaultValue="" value="" onChange={(e) => {}}>
                  {connectorTypes.map((type) => (
                    <MenuItem key={type.type} value={type.type}>
                      {type.icon} {type.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Provider</InputLabel>
                <Select label="Provider" defaultValue="" value="" onChange={(e) => {}}>
                  <MenuItem value="salesforce">Salesforce</MenuItem>
                  <MenuItem value="hubspot">HubSpot</MenuItem>
                  <MenuItem value="postgresql">PostgreSQL</MenuItem>
                  <MenuItem value="mysql">MySQL</MenuItem>
                  <MenuItem value="gmail">Gmail</MenuItem>
                  <MenuItem value="slack">Slack</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid xs={12}>
              <TextField
                fullWidth
                label="Connector Name"
                placeholder="e.g., Salesforce CRM"
                required
              />
            </Grid>
            <Grid xs={12} sm={6}>
              <TextField
                fullWidth
                label="API Key / Client ID"
                placeholder="Enter your API key"
                required
              />
            </Grid>
            <Grid xs={12} sm={6}>
              <TextField
                fullWidth
                label="Secret Key / Client Secret"
                placeholder="Enter your secret key"
                type="password"
                required
              />
            </Grid>
            <Grid xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Sync Frequency</InputLabel>
                <Select label="Sync Frequency" defaultValue="Every hour" value="" onChange={(e) => {}}>
                  <MenuItem value="Every 15 minutes">Every 15 minutes</MenuItem>
                  <MenuItem value="Every 30 minutes">Every 30 minutes</MenuItem>
                  <MenuItem value="Every hour">Every hour</MenuItem>
                  <MenuItem value="Daily">Daily</MenuItem>
                  <MenuItem value="Weekly">Weekly</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Data Types</InputLabel>
                <Select
                  label="Data Types"
                  multiple
                  defaultValue={['contacts', 'leads']}
                  value={selectedDataTypes}
                  onChange={(e) => setSelectedDataTypes(e.target.value as string[])}
                  renderValue={(selected) => (
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                      {selected.map((value) => (
                        <Chip key={value} label={value} size="small" />
                      ))}
                    </Box>
                  )}
                >
                  <MenuItem value="contacts">Contacts</MenuItem>
                  <MenuItem value="leads">Leads</MenuItem>
                  <MenuItem value="opportunities">Opportunities</MenuItem>
                  <MenuItem value="accounts">Accounts</MenuItem>
                  <MenuItem value="emails">Emails</MenuItem>
                  <MenuItem value="events">Events</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid xs={12}>
              <FormControl fullWidth>
                <InputLabel>Connect to Agents</InputLabel>
                <Select
                  label="Connect to Agents"
                  multiple
                  value={selectedAgents}
                  onChange={(e) => setSelectedAgents(e.target.value as string[])}
                  renderValue={(selected) => (
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                      {selected.map((value) => (
                        <Chip key={value} label={value} size="small" color="primary" />
                      ))}
                    </Box>
                  )}
                >
                  <MenuItem value="Sales Agent">Sales Agent</MenuItem>
                  <MenuItem value="Customer Support Agent">Customer Support Agent</MenuItem>
                  <MenuItem value="Marketing Agent">Marketing Agent</MenuItem>
                  <MenuItem value="Analytics Agent">Analytics Agent</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid xs={12}>
              <FormControlLabel
                control={<Switch defaultChecked />}
                label="Active"
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAddDialogOpen(false)}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              setAddDialogOpen(false);
              setSnackbar({
                open: true,
                message: 'Connector added successfully',
                severity: 'success',
              });
            }}
            variant="contained"
          >
            Add Connector
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit Connector Dialog */}
      <Dialog open={editDialogOpen} onClose={() => setEditDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Edit Data Connector</DialogTitle>
        <DialogContent>
          {selectedConnector && (
            <Grid container spacing={3} sx={{ mt: 1 }}>
                          <Grid xs={12}>
              <TextField
                fullWidth
                label="Connector Name"
                defaultValue={selectedConnector.name}
                required
              />
            </Grid>
            <Grid xs={12} sm={6}>
              <TextField
                fullWidth
                label="API Key / Client ID"
                placeholder="Enter your API key"
                required
              />
            </Grid>
            <Grid xs={12} sm={6}>
              <TextField
                fullWidth
                label="Secret Key / Client Secret"
                placeholder="Enter your secret key"
                type="password"
                required
              />
            </Grid>
            <Grid xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Sync Frequency</InputLabel>
                <Select label="Sync Frequency" defaultValue={selectedConnector.syncFrequency} value="" onChange={(e) => {}}>
                  <MenuItem value="Every 15 minutes">Every 15 minutes</MenuItem>
                  <MenuItem value="Every 30 minutes">Every 30 minutes</MenuItem>
                  <MenuItem value="Every hour">Every hour</MenuItem>
                  <MenuItem value="Daily">Daily</MenuItem>
                  <MenuItem value="Weekly">Weekly</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Data Types</InputLabel>
                <Select
                  label="Data Types"
                  multiple
                  defaultValue={selectedConnector.dataTypes}
                  value={selectedDataTypes}
                  onChange={(e) => setSelectedDataTypes(e.target.value as string[])}
                  renderValue={(selected) => (
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                      {selected.map((value) => (
                        <Chip key={value} label={value} size="small" />
                      ))}
                    </Box>
                  )}
                >
                  {selectedConnector.dataTypes.map((type) => (
                    <MenuItem key={type} value={type}>
                      {type}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid xs={12}>
              <FormControlLabel
                control={<Switch defaultChecked={selectedConnector.status === 'connected'} />}
                label="Active"
              />
            </Grid>
            </Grid>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditDialogOpen(false)}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              setEditDialogOpen(false);
              setSnackbar({
                open: true,
                message: 'Connector updated successfully',
                severity: 'success',
              });
            }}
            variant="contained"
          >
            Update Connector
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