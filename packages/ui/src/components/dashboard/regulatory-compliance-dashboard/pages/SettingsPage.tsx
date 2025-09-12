// @ts-nocheck
"use client";

import * as React from 'react';
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Divider from '@mui/material/Divider';
import Paper from '@mui/material/Paper';
import Switch from '@mui/material/Switch';
import FormControlLabel from '@mui/material/FormControlLabel';
import Checkbox from '@mui/material/Checkbox';
import Avatar from '@mui/material/Avatar';
import {
  DashboardCard,
  DataTable,
  StatusBadge,
  Modal,
  TextInput,
} from '../components';
import {
  People,
  History,
  IntegrationInstructions,
  Notifications,
  Add,
  Edit,
  Delete,
  Search,
  AccountCircle,
  Business,
  AccountBalance,
  Description,
  Email,
  Warning,
  CheckCircle,
  Cancel,
} from '@mui/icons-material';

// --- Interfaces ---
export interface User {
  id: string;
  name: string;
  email: string;
  role: 'Administrator' | 'Finance' | 'Legal' | 'Viewer';
  avatar?: string;
  lastLogin?: string;
  status: 'active' | 'inactive';
}

export interface AuditLog {
  id: string;
  timestamp: string;
  user: string;
  action: string;
  details: string;
  severity: 'info' | 'warning' | 'error' | 'success';
}

export interface Integration {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  status: 'connected' | 'disconnected' | 'pending';
  lastSync?: string;
}

export interface NotificationPreference {
  id: string;
  label: string;
  description: string;
  enabled: boolean;
  type: 'email' | 'in-app' | 'both';
}

// --- Mock Data ---
const mockUsers: User[] = [
  {
    id: '1',
    name: 'John Smith',
    email: 'john.smith@company.com',
    role: 'Administrator',
    lastLogin: '2024-10-15T10:30:00Z',
    status: 'active',
  },
  {
    id: '2',
    name: 'Jane Doe',
    email: 'jane.doe@company.com',
    role: 'Finance',
    lastLogin: '2024-10-14T15:45:00Z',
    status: 'active',
  },
  {
    id: '3',
    name: 'Robert Johnson',
    email: 'robert.johnson@company.com',
    role: 'Legal',
    lastLogin: '2024-10-13T09:20:00Z',
    status: 'active',
  },
  {
    id: '4',
    name: 'Sarah Wilson',
    email: 'sarah.wilson@company.com',
    role: 'Viewer',
    lastLogin: '2024-10-12T14:15:00Z',
    status: 'inactive',
  },
];

const mockAuditLogs: AuditLog[] = [
  {
    id: '1',
    timestamp: '2024-10-15T10:30:00Z',
    user: 'John Smith',
    action: 'User Login',
    details: 'Successfully logged into the system',
    severity: 'info',
  },
  {
    id: '2',
    timestamp: '2024-10-15T09:15:00Z',
    user: 'Jane Doe',
    action: 'Document Upload',
    details: 'Uploaded Form MGT-7A for FY 2024-25',
    severity: 'success',
  },
  {
    id: '3',
    timestamp: '2024-10-15T08:45:00Z',
    user: 'Robert Johnson',
    action: 'User Management',
    details: 'Added new user: Sarah Wilson',
    severity: 'info',
  },
  {
    id: '4',
    timestamp: '2024-10-14T16:30:00Z',
    user: 'John Smith',
    action: 'System Configuration',
    details: 'Updated notification preferences',
    severity: 'info',
  },
  {
    id: '5',
    timestamp: '2024-10-14T14:20:00Z',
    user: 'Jane Doe',
    action: 'Failed Login Attempt',
    details: 'Invalid password entered',
    severity: 'warning',
  },
  {
    id: '6',
    timestamp: '2024-10-14T11:10:00Z',
    user: 'Robert Johnson',
    action: 'Integration Update',
    details: 'Connected to MCA Portal API',
    severity: 'success',
  },
];

const mockIntegrations: Integration[] = [
  {
    id: '1',
    name: 'MCA Portal API',
    description: 'Direct integration with Ministry of Corporate Affairs portal for automated filings',
    icon: <Business />,
    status: 'connected',
    lastSync: '2024-10-15T10:00:00Z',
  },
  {
    id: '2',
    name: 'Bank Account Feed',
    description: 'Real-time bank transaction data for compliance monitoring',
    icon: <AccountBalance />,
    status: 'disconnected',
  },
  {
    id: '3',
    name: 'Accounting Software',
    description: 'Integration with your accounting software for financial data',
    icon: <Description />,
    status: 'pending',
  },
];

const mockNotificationPreferences: NotificationPreference[] = [
  {
    id: '1',
    label: 'Email for deadlines 7 days away',
    description: 'Receive email notifications when tasks are due within 7 days',
    enabled: true,
    type: 'email',
  },
  {
    id: '2',
    label: 'In-app alert for overdue tasks',
    description: 'Show in-app notifications for tasks that are overdue',
    enabled: true,
    type: 'in-app',
  },
  {
    id: '3',
    label: 'Email for regulatory updates',
    description: 'Get notified via email when new regulatory updates are available',
    enabled: false,
    type: 'email',
  },
  {
    id: '4',
    label: 'Weekly compliance summary',
    description: 'Receive a weekly summary of all compliance activities',
    enabled: true,
    type: 'both',
  },
  {
    id: '5',
    label: 'Integration status alerts',
    description: 'Get notified when integrations fail or need attention',
    enabled: true,
    type: 'both',
  },
];

// --- Navigation Items ---
const navigationItems = [
  {
    id: 'users',
    name: 'User Management',
    icon: <People />,
  },
  {
    id: 'audit',
    name: 'Audit Trail',
    icon: <History />,
  },
  {
    id: 'integrations',
    name: 'Integrations',
    icon: <IntegrationInstructions />,
  },
  {
    id: 'notifications',
    name: 'Notification Preferences',
    icon: <Notifications />,
  },
];

export default function SettingsPage() {
  const theme = useTheme();
  const [selectedSection, setSelectedSection] = React.useState('users');
  const [users, setUsers] = React.useState<User[]>(mockUsers);
  const [integrations, setIntegrations] = React.useState<Integration[]>(mockIntegrations);
  const [notificationPreferences, setNotificationPreferences] = React.useState<NotificationPreference[]>(mockNotificationPreferences);
  const [showAddUserModal, setShowAddUserModal] = React.useState(false);
  const [showEditUserModal, setShowEditUserModal] = React.useState(false);
  const [selectedUser, setSelectedUser] = React.useState<User | null>(null);
  const [newUser, setNewUser] = React.useState({ name: '', email: '', role: 'Viewer' as const });

  // Handle section navigation
  const handleSectionChange = (sectionId: string) => {
    setSelectedSection(sectionId);
  };

  // Handle add user
  const handleAddUser = () => {
    const user: User = {
      id: Date.now().toString(),
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
      status: 'active',
    };
    setUsers([...users, user]);
    setNewUser({ name: '', email: '', role: 'Viewer' });
    setShowAddUserModal(false);
  };

  // Handle edit user
  const handleEditUser = () => {
    if (selectedUser) {
      setUsers(users.map(user => 
        user.id === selectedUser.id ? selectedUser : user
      ));
      setShowEditUserModal(false);
      setSelectedUser(null);
    }
  };

  // Handle delete user
  const handleDeleteUser = (userId: string) => {
    setUsers(users.filter(user => user.id !== userId));
  };

  // Handle integration toggle
  const handleIntegrationToggle = (integrationId: string) => {
    setIntegrations(integrations.map(integration => {
      if (integration.id === integrationId) {
        const newStatus = integration.status === 'connected' ? 'disconnected' : 'connected';
        return {
          ...integration,
          status: newStatus,
          lastSync: newStatus === 'connected' ? new Date().toISOString() : undefined,
        };
      }
      return integration;
    }));
  };

  // Handle notification preference toggle
  const handleNotificationToggle = (preferenceId: string) => {
    setNotificationPreferences(notificationPreferences.map(preference => 
      preference.id === preferenceId 
        ? { ...preference, enabled: !preference.enabled }
        : preference
    ));
  };

  // Get role badge type
  const getRoleBadgeType = (role: string) => {
    switch (role) {
      case 'Administrator': return 'error';
      case 'Finance': return 'warning';
      case 'Legal': return 'info';
      case 'Viewer': return 'success';
      default: return 'info';
    }
  };

  // Get status badge type
  const getStatusBadgeType = (status: string) => {
    return status === 'active' ? 'success' : 'warning';
  };

  // Get severity badge type
  const getSeverityBadgeType = (severity: string) => {
    switch (severity) {
      case 'success': return 'success';
      case 'warning': return 'warning';
      case 'error': return 'error';
      case 'info':
      default: return 'info';
    }
  };

  // User Management DataTable columns and rows
  const userTableColumns = [
    { field: 'name', headerName: 'Name', width: 200 },
    { field: 'email', headerName: 'Email', width: 250 },
    {
      field: 'role',
      headerName: 'Role',
      width: 150,
      renderCell: (params: any) => (
        <StatusBadge
          status={getRoleBadgeType(params.row.role)}
          label={params.row.role}
        />
      ),
    },
    {
      field: 'status',
      headerName: 'Status',
      width: 120,
      renderCell: (params: any) => (
        <StatusBadge
          status={getStatusBadgeType(params.row.status)}
          label={params.row.status}
        />
      ),
    },
    {
      field: 'actions',
      headerName: 'Actions',
      width: 150,
      renderCell: (params: any) => (
        <Stack direction="row" spacing={1}>
          <Button
            variant="outlined"
            size="small"
            startIcon={<Edit />}
            onClick={() => {
              setSelectedUser(params.row.originalUser);
              setShowEditUserModal(true);
            }}
          >
            Edit
          </Button>
          <Button
            variant="outlined"
            size="small"
            color="error"
            startIcon={<Delete />}
            onClick={() => handleDeleteUser(params.row.originalUser.id)}
          >
            Remove
          </Button>
        </Stack>
      ),
      sortable: false,
      filterable: false,
    },
  ];

  const userTableRows = users.map(user => ({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status,
    originalUser: user,
  }));

  // Audit Trail DataTable columns and rows
  const auditTableColumns = [
    { field: 'timestamp', headerName: 'Timestamp', width: 180 },
    { field: 'user', headerName: 'User', width: 150 },
    { field: 'action', headerName: 'Action', width: 200 },
    { field: 'details', headerName: 'Details', width: 300 },
    {
      field: 'severity',
      headerName: 'Severity',
      width: 120,
      renderCell: (params: any) => (
        <StatusBadge
          status={getSeverityBadgeType(params.row.severity)}
          label={params.row.severity}
        />
      ),
    },
  ];

  const auditTableRows = mockAuditLogs.map(log => ({
    id: log.id,
    timestamp: new Date(log.timestamp).toLocaleString(),
    user: log.user,
    action: log.action,
    details: log.details,
    severity: log.severity,
  }));

  return (
    <Box sx={{ width: '100%', height: '100vh', display: 'flex' }}>
      {/* Left Navigation */}
      <Paper
        elevation={1}
        sx={{
          width: 280,
          borderRight: 1,
          borderColor: 'divider',
          overflow: 'auto',
        }}
      >
        <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
          <Typography variant="h6" fontWeight={600}>
            Settings & Administration
          </Typography>
        </Box>

        <List sx={{ p: 0 }}>
          {navigationItems.map((item) => (
            <ListItem key={item.id} disablePadding>
              <ListItemButton
                selected={selectedSection === item.id}
                onClick={() => handleSectionChange(item.id)}
                sx={{
                  '&.Mui-selected': {
                    backgroundColor: 'primary.main',
                    color: 'primary.contrastText',
                    '&:hover': {
                      backgroundColor: 'primary.dark',
                    },
                    '& .MuiListItemIcon-root': {
                      color: 'primary.contrastText',
                    },
                  },
                }}
              >
                <ListItemIcon sx={{ minWidth: 40 }}>
                  {item.icon}
                </ListItemIcon>
                <ListItemText
                  primary={item.name}
                  primaryTypographyProps={{
                    fontSize: '0.875rem',
                    fontWeight: selectedSection === item.id ? 600 : 400,
                  }}
                />
              </ListItemButton>
            </ListItem>
          ))}
        </List>
      </Paper>

      {/* Main Content */}
      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {selectedSection === 'users' && (
          <Box sx={{ p: 3, flex: 1, overflow: 'auto' }}>
            <Stack spacing={3}>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Typography variant="h5" fontWeight={600}>
                  User Management
                </Typography>
                <Button
                  variant="contained"
                  startIcon={<Add />}
                  onClick={() => setShowAddUserModal(true)}
                >
                  Add New User
                </Button>
              </Stack>

              <DashboardCard title="Users">
                <DataTable
                  columns={userTableColumns}
                  rows={userTableRows}
                  title="Users"
                  searchable
                  filterable
                  sortable
                />
              </DashboardCard>
            </Stack>
          </Box>
        )}

        {selectedSection === 'audit' && (
          <Box sx={{ p: 3, flex: 1, overflow: 'auto' }}>
            <Stack spacing={3}>
              <Typography variant="h5" fontWeight={600}>
                Audit Trail
              </Typography>

              <DashboardCard title="System Activity Log">
                <DataTable
                  columns={auditTableColumns}
                  rows={auditTableRows}
                  title="Audit Log"
                  searchable
                  filterable
                  sortable
                />
              </DashboardCard>
            </Stack>
          </Box>
        )}

        {selectedSection === 'integrations' && (
          <Box sx={{ p: 3, flex: 1, overflow: 'auto' }}>
            <Stack spacing={3}>
              <Typography variant="h5" fontWeight={600}>
                Integrations
              </Typography>

              <Grid container spacing={2}>
                {integrations.map((integration) => (
                  <Grid xs={12} sm={6} md={4} key={integration.id}>
                    <DashboardCard title={integration.name}>
                      <Stack spacing={2}>
                        <Stack direction="row" alignItems="center" spacing={2}>
                          <Box sx={{ color: 'primary.main' }}>
                            {integration.icon}
                          </Box>
                          <StatusBadge
                            status={integration.status === 'connected' ? 'success' : integration.status === 'pending' ? 'warning' : 'error'}
                            label={integration.status}
                          />
                        </Stack>
                        
                        <Typography variant="body2" color="text.secondary">
                          {integration.description}
                        </Typography>

                        {integration.lastSync && (
                          <Typography variant="caption" color="text.secondary">
                            Last sync: {new Date(integration.lastSync).toLocaleString()}
                          </Typography>
                        )}

                        <Stack direction="row" spacing={1}>
                          <Button
                            variant={integration.status === 'connected' ? 'outlined' : 'contained'}
                            size="small"
                            startIcon={integration.status === 'connected' ? <Cancel /> : <CheckCircle />}
                            onClick={() => handleIntegrationToggle(integration.id)}
                          >
                            {integration.status === 'connected' ? 'Disconnect' : 'Connect'}
                          </Button>
                        </Stack>
                      </Stack>
                    </DashboardCard>
                  </Grid>
                ))}
              </Grid>
            </Stack>
          </Box>
        )}

        {selectedSection === 'notifications' && (
          <Box sx={{ p: 3, flex: 1, overflow: 'auto' }}>
            <Stack spacing={3}>
              <Typography variant="h5" fontWeight={600}>
                Notification Preferences
              </Typography>

              <DashboardCard title="Email & In-App Notifications">
                <Stack spacing={2}>
                  {notificationPreferences.map((preference) => (
                    <Card key={preference.id} variant="outlined">
                      <CardContent>
                        <Stack direction="row" justifyContent="space-between" alignItems="center">
                          <Box sx={{ flex: 1 }}>
                            <Typography variant="subtitle1" fontWeight={500}>
                              {preference.label}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              {preference.description}
                            </Typography>
                          </Box>
                          <Switch
                            checked={preference.enabled}
                            onChange={() => handleNotificationToggle(preference.id)}
                            color="primary"
                          />
                        </Stack>
                      </CardContent>
                    </Card>
                  ))}
                </Stack>
              </DashboardCard>
            </Stack>
          </Box>
        )}
      </Box>

      {/* Add User Modal */}
      <Modal
        open={showAddUserModal}
        onClose={() => setShowAddUserModal(false)}
        title="Add New User"
        maxWidth="sm"
      >
        <Stack spacing={3}>
          <TextInput
            label="Name"
            placeholder="Enter full name"
            value={newUser.name}
            onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
            fullWidth
          />
          <TextInput
            label="Email"
            type="email"
            placeholder="Enter email address"
            value={newUser.email}
            onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
            fullWidth
          />
          <TextInput
            label="Role"
            select
            value={newUser.role}
            onChange={(e) => setNewUser({ ...newUser, role: e.target.value as any })}
            fullWidth
            options={[
              { value: 'Administrator', label: 'Administrator' },
              { value: 'Finance', label: 'Finance' },
              { value: 'Legal', label: 'Legal' },
              { value: 'Viewer', label: 'Viewer' },
            ]}
          />

          <Stack direction="row" spacing={2} justifyContent="flex-end">
            <Button
              variant="outlined"
              onClick={() => setShowAddUserModal(false)}
            >
              Cancel
            </Button>
            <Button
              variant="contained"
              onClick={handleAddUser}
              disabled={!newUser.name || !newUser.email}
            >
              Add User
            </Button>
          </Stack>
        </Stack>
      </Modal>

      {/* Edit User Modal */}
      <Modal
        open={showEditUserModal}
        onClose={() => setShowEditUserModal(false)}
        title="Edit User"
        maxWidth="sm"
      >
        {selectedUser && (
          <Stack spacing={3}>
            <TextInput
              label="Name"
              placeholder="Enter full name"
              value={selectedUser.name}
              onChange={(e) => setSelectedUser({ ...selectedUser, name: e.target.value })}
              fullWidth
            />
            <TextInput
              label="Email"
              type="email"
              placeholder="Enter email address"
              value={selectedUser.email}
              onChange={(e) => setSelectedUser({ ...selectedUser, email: e.target.value })}
              fullWidth
            />
            <TextInput
              label="Role"
              select
              value={selectedUser.role}
              onChange={(e) => setSelectedUser({ ...selectedUser, role: e.target.value as any })}
              fullWidth
              options={[
                { value: 'Administrator', label: 'Administrator' },
                { value: 'Finance', label: 'Finance' },
                { value: 'Legal', label: 'Legal' },
                { value: 'Viewer', label: 'Viewer' },
              ]}
            />

            <Stack direction="row" spacing={2} justifyContent="flex-end">
              <Button
                variant="outlined"
                onClick={() => setShowEditUserModal(false)}
              >
                Cancel
              </Button>
              <Button
                variant="contained"
                onClick={handleEditUser}
                disabled={!selectedUser.name || !selectedUser.email}
              >
                Save Changes
              </Button>
            </Stack>
          </Stack>
        )}
      </Modal>
    </Box>
  );
} 