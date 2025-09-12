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
import { PieChart } from '@mui/x-charts/PieChart';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import PersonIcon from '@mui/icons-material/Person';
import GroupIcon from '@mui/icons-material/Group';
import SecurityIcon from '@mui/icons-material/Security';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorIcon from '@mui/icons-material/Error';
import WarningIcon from '@mui/icons-material/Warning';
import InfoIcon from '@mui/icons-material/Info';
import DownloadIcon from '@mui/icons-material/Download';
import RefreshIcon from '@mui/icons-material/Refresh';
import { useRouter } from 'next/navigation';
import StatCard from '../components/StatCard';
// import { rbacData } from './demo-data/rbacData';

// Temporary fallback data while import issue is resolved
const fallbackRbacData = {
  users: [
    {
      id: 'user-001',
      name: 'John Smith',
      email: 'john.smith@company.com',
      role: 'Admin',
      department: 'IT',
      status: 'active' as const,
      lastLogin: '2024-01-15T10:30:00Z',
      permissions: ['agent:create', 'agent:edit', 'agent:delete', 'analytics:view', 'security:manage'],
      assignedAgents: ['agent-001', 'agent-002', 'agent-003'],
      createdAt: '2023-06-01T00:00:00Z',
    },
  ],
  roles: [
    {
      id: 'role-001',
      name: 'Admin',
      description: 'Full system access with all permissions',
      permissions: ['agent:create', 'agent:edit', 'agent:delete', 'agent:view', 'analytics:view', 'analytics:export', 'security:manage', 'security:audit', 'billing:manage', 'billing:view', 'settings:manage'],
      userCount: 1,
      isSystem: true,
      createdAt: '2023-01-01T00:00:00Z',
      lastModified: '2023-01-01T00:00:00Z',
    },
  ],
  permissions: [
    {
      id: 'perm-001',
      name: 'agent:create',
      category: 'agent' as const,
      description: 'Create new AI agents',
      assignedRoles: ['Admin', 'Manager'],
      isSystem: true,
    },
    {
      id: 'perm-002',
      name: 'analytics:view',
      category: 'analytics' as const,
      description: 'View analytics and reports',
      assignedRoles: ['Admin', 'Manager', 'Analyst', 'Agent', 'Viewer', 'Security Admin', 'Billing Admin'],
      isSystem: true,
    },
    {
      id: 'perm-003',
      name: 'security:manage',
      category: 'security' as const,
      description: 'Manage security settings',
      assignedRoles: ['Admin', 'Security Admin'],
      isSystem: true,
    },
    {
      id: 'perm-004',
      name: 'billing:manage',
      category: 'billing' as const,
      description: 'Manage billing and subscriptions',
      assignedRoles: ['Admin', 'Billing Admin'],
      isSystem: true,
    },
    {
      id: 'perm-005',
      name: 'settings:manage',
      category: 'settings' as const,
      description: 'Manage system settings',
      assignedRoles: ['Admin'],
      isSystem: true,
    },
  ],
};

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  department: string;
  status: 'active' | 'inactive' | 'pending';
  lastLogin: string;
  permissions: string[];
  assignedAgents: string[];
  createdAt: string;
}

interface Role {
  id: string;
  name: string;
  description: string;
  permissions: string[];
  userCount: number;
  isSystem: boolean;
  createdAt: string;
  lastModified: string;
}

interface Permission {
  id: string;
  name: string;
  category: 'agent' | 'analytics' | 'security' | 'billing' | 'settings';
  description: string;
  assignedRoles: string[];
  isSystem: boolean;
}

export default function RoleBasedAccess() {
  const router = useRouter();
  
  const [users, setUsers] = React.useState<User[]>(fallbackRbacData?.users || []);
  const [roles, setRoles] = React.useState<Role[]>(fallbackRbacData?.roles || []);
  const [permissions, setPermissions] = React.useState<Permission[]>(fallbackRbacData?.permissions || []);
  
  const [selectedUser, setSelectedUser] = React.useState<User | null>(null);
  const [selectedRole, setSelectedRole] = React.useState<Role | null>(null);
  const [userDialogOpen, setUserDialogOpen] = React.useState(false);
  const [roleDialogOpen, setRoleDialogOpen] = React.useState(false);
  const [snackbar, setSnackbar] = React.useState<{ open: boolean; message: string; severity: 'success' | 'error' | 'info' }>({
    open: false,
    message: '',
    severity: 'info',
  });

  const rbacStats = {
    totalUsers: users.length,
    activeUsers: users.filter(u => u.status === 'active').length,
    totalRoles: roles.length,
    systemRoles: roles.filter(r => r.isSystem).length,
  };

  const stats = [
    {
      title: 'Total Users',
      value: rbacStats.totalUsers.toString(),
      trend: 'up',
      trendValue: '+5',
      interval: 'this month',
      data: [45, 48, 52, 55, 58, 62, 65],
    },
    {
      title: 'Active Users',
      value: rbacStats.activeUsers.toString(),
      trend: 'up',
      trendValue: '+3',
      interval: 'this month',
      data: [42, 45, 48, 50, 52, 55, 58],
    },
    {
      title: 'User Roles',
      value: rbacStats.totalRoles.toString(),
      trend: 'up',
      trendValue: '+1',
      interval: 'this quarter',
      data: [5, 5, 6, 6, 6, 7, 7],
    },
    {
      title: 'System Roles',
      value: rbacStats.systemRoles.toString(),
      trend: 'neutral',
      trendValue: '0',
      interval: 'this quarter',
      data: [3, 3, 3, 3, 3, 3, 3],
    },
  ] as const;

  const userColumns: GridColDef[] = [
    {
      field: 'name',
      headerName: 'User',
      flex: 1,
      minWidth: 200,
      renderCell: (params) => (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Avatar sx={{ width: 32, height: 32 }}>
            <PersonIcon />
          </Avatar>
          <Box>
            <Typography variant="body2" fontWeight="bold">
              {params.value}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {params.row.email}
            </Typography>
          </Box>
        </Box>
      ),
    },
    {
      field: 'role',
      headerName: 'Role',
      width: 150,
      renderCell: (params) => (
        <Chip
          label={params.value}
          size="small"
          color="primary"
          variant="outlined"
        />
      ),
    },
    {
      field: 'department',
      headerName: 'Department',
      width: 150,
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
      field: 'lastLogin',
      headerName: 'Last Login',
      width: 150,
      renderCell: (params) => new Date(params.value).toLocaleDateString(),
    },
    {
      field: 'assignedAgents',
      headerName: 'Assigned Agents',
      width: 150,
      renderCell: (params) => (
        <Typography variant="body2">
          {params.value.length} agents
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
            onClick={() => handleViewUser(params.row)}
          >
            <EditIcon />
          </IconButton>
          <IconButton
            size="small"
            onClick={() => handleDeleteUser(params.row)}
          >
            <DeleteIcon />
          </IconButton>
        </Stack>
      ),
    },
  ];

  const roleColumns: GridColDef[] = [
    {
      field: 'name',
      headerName: 'Role Name',
      flex: 1,
      minWidth: 200,
    },
    {
      field: 'description',
      headerName: 'Description',
      flex: 1,
      minWidth: 250,
    },
    {
      field: 'userCount',
      headerName: 'Users',
      width: 100,
      renderCell: (params) => (
        <Chip
          label={params.value}
          size="small"
          color="secondary"
          variant="outlined"
        />
      ),
    },
    {
      field: 'permissions',
      headerName: 'Permissions',
      width: 150,
      renderCell: (params) => (
        <Typography variant="body2">
          {Array.isArray(params.value) ? params.value.length : 0} permissions
        </Typography>
      ),
    },
    {
      field: 'isSystem',
      headerName: 'Type',
      width: 120,
      renderCell: (params) => (
        <Chip
          label={params.value ? 'System' : 'Custom'}
          size="small"
          color={params.value ? 'warning' : 'success'}
          variant="outlined"
        />
      ),
    },
    {
      field: 'lastModified',
      headerName: 'Last Modified',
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
            onClick={() => handleViewRole(params.row)}
            disabled={params.row.isSystem}
          >
            <EditIcon />
          </IconButton>
          <IconButton
            size="small"
            onClick={() => handleDeleteRole(params.row)}
            disabled={params.row.isSystem}
          >
            <DeleteIcon />
          </IconButton>
        </Stack>
      ),
    },
  ];

  const permissionColumns: GridColDef[] = [
    {
      field: 'name',
      headerName: 'Permission',
      flex: 1,
      minWidth: 200,
    },
    {
      field: 'category',
      headerName: 'Category',
      width: 120,
      renderCell: (params) => (
        <Chip
          label={params.value}
          size="small"
          color={getCategoryColor(params.value)}
          variant="outlined"
        />
      ),
    },
    {
      field: 'description',
      headerName: 'Description',
      flex: 1,
      minWidth: 250,
    },
    {
      field: 'assignedRoles',
      headerName: 'Assigned Roles',
      width: 150,
      renderCell: (params) => (
        <Typography variant="body2">
          {Array.isArray(params.value) ? params.value.length : 0} roles
        </Typography>
      ),
    },
    {
      field: 'isSystem',
      headerName: 'Type',
      width: 120,
      renderCell: (params) => (
        <Chip
          label={params.value ? 'System' : 'Custom'}
          size="small"
          color={params.value ? 'warning' : 'success'}
          variant="outlined"
        />
      ),
    },
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'success';
      case 'inactive': return 'error';
      case 'pending': return 'warning';
      default: return 'default';
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'agent': return 'primary';
      case 'analytics': return 'secondary';
      case 'security': return 'error';
      case 'billing': return 'warning';
      case 'settings': return 'info';
      default: return 'default';
    }
  };

  const handleViewUser = (user: User) => {
    setSelectedUser(user);
    setUserDialogOpen(true);
  };

  const handleViewRole = (role: Role) => {
    setSelectedRole(role);
    setRoleDialogOpen(true);
  };

  const handleDeleteUser = (user: User) => {
    setSnackbar({
      open: true,
      message: `User ${user.name} deleted`,
      severity: 'success',
    });
  };

  const handleDeleteRole = (role: Role) => {
    setSnackbar({
      open: true,
      message: `Role ${role.name} deleted`,
      severity: 'success',
    });
  };

  const handleRefreshData = () => {
    setSnackbar({
      open: true,
      message: 'RBAC data refreshed',
      severity: 'success',
    });
  };

  const handleExportData = () => {
    setSnackbar({
      open: true,
      message: 'RBAC report exported',
      severity: 'success',
    });
  };

  // Chart data - using hardcoded data for now
  // const userRoleDistribution = roles?.map(role => ({
  //   role: role.name,
  //   users: role.userCount,
  // })) || [];

  // const permissionCategoryDistribution = (permissions && Array.isArray(permissions)) ? [
  //   { category: 'Agent Management', count: permissions.filter(p => p.category === 'agent').length },
  //   { category: 'Analytics', count: permissions.filter(p => p.category === 'analytics').length },
  //   { category: 'Security', count: permissions.filter(p => p.category === 'security').length },
  //   { category: 'Billing', count: permissions.filter(p => p.category === 'billing').length },
  //   { category: 'Settings', count: permissions.filter(p => p.category === 'settings').length },
  // ] : [
  //   { category: 'Agent Management', count: 0 },
  //   { category: 'Analytics', count: 0 },
  //   { category: 'Security', count: 0 },
  //   { category: 'Billing', count: 0 },
  //   { category: 'Settings', count: 0 },
  // ];

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' } }}>
      {/* Header */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Role-Based Access Control
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Manage user roles, permissions, and access controls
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
          onClick={() => setUserDialogOpen(true)}
        >
          Add User
        </Button>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => setRoleDialogOpen(true)}
        >
          Create Role
        </Button>
      </Box>

      {/* Charts Section */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid size={{ xs: 12, lg: 6 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                User Distribution by Role
              </Typography>
              <Box sx={{ height: 300 }}>
                <BarChart
                  dataset={[
                    { role: 'Admin', users: 1 },
                    { role: 'Manager', users: 2 },
                    { role: 'Analyst', users: 1 },
                    { role: 'Agent', users: 1 },
                    { role: 'Viewer', users: 1 },
                  ]}
                  xAxis={[{ scaleType: 'band', dataKey: 'role' }]}
                  series={[{ dataKey: 'users', color: '#2196f3' }]}
                  height={300}
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, lg: 6 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Permissions by Category
              </Typography>
              <Box sx={{ height: 300 }}>
                <PieChart
                  series={[
                    {
                      data: [
                        { id: 0, value: 5, label: 'Agent Management', color: '#2196f3' },
                        { id: 1, value: 3, label: 'Analytics', color: '#ff9800' },
                        { id: 2, value: 2, label: 'Security', color: '#f44336' },
                        { id: 3, value: 2, label: 'Billing', color: '#4caf50' },
                        { id: 4, value: 1, label: 'Settings', color: '#9c27b0' },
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

      {/* Users Table */}
      <Card sx={{ mb: 4 }}>
        <CardContent>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="h6">
              Users
            </Typography>
            <Button
              variant="outlined"
              size="small"
              onClick={() => router.push('/website-agent/security/users')}
            >
              View All
            </Button>
          </Box>
          <Box sx={{ height: 400 }}>
            <DataGrid
              rows={users}
              columns={userColumns}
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

      {/* Roles and Permissions Grid */}
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, lg: 6 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Roles
              </Typography>
              <Box sx={{ height: 400 }}>
                <DataGrid
                  rows={roles}
                  columns={roleColumns}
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
                Permissions
              </Typography>
              <Box sx={{ height: 400 }}>
                <DataGrid
                  rows={permissions}
                  columns={permissionColumns}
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

      {/* User Details Dialog */}
      <Dialog open={userDialogOpen} onClose={() => setUserDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          {selectedUser ? 'Edit User' : 'Add User'}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={3} sx={{ mt: 1 }}>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  label="Name"
                  defaultValue={selectedUser?.name || ''}
                />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  label="Email"
                  defaultValue={selectedUser?.email || ''}
                />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <FormControl fullWidth>
                  <InputLabel>Role</InputLabel>
                  <Select
                    label="Role"
                    defaultValue={selectedUser?.role || ''}
                  >
                    {roles.map((role) => (
                      <MenuItem key={role.id} value={role.name}>
                        {role.name}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  label="Department"
                  defaultValue={selectedUser?.department || ''}
                />
              </Grid>
            </Grid>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setUserDialogOpen(false)}>
            Cancel
          </Button>
          <Button variant="contained">
            {selectedUser ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Role Details Dialog */}
      <Dialog open={roleDialogOpen} onClose={() => setRoleDialogOpen(false)} maxWidth="lg" fullWidth>
        <DialogTitle>
          {selectedRole ? 'Edit Role' : 'Create Role'}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={3} sx={{ mt: 1 }}>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  label="Role Name"
                  defaultValue={selectedRole?.name || ''}
                />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  label="Description"
                  defaultValue={selectedRole?.description || ''}
                />
              </Grid>
            </Grid>
            <Box>
              <Typography variant="h6" gutterBottom>
                Permissions
              </Typography>
              <Grid container spacing={2}>
                {permissions.map((permission) => (
                  <Grid key={permission.id} size={{ xs: 12, md: 6 }}>
                    <FormControlLabel
                      control={
                        <Switch
                          defaultChecked={selectedRole?.permissions.includes(permission.name) || false}
                        />
                      }
                      label={
                        <Box>
                          <Typography variant="body2" fontWeight="bold">
                            {permission.name}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {permission.description}
                          </Typography>
                        </Box>
                      }
                    />
                  </Grid>
                ))}
              </Grid>
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRoleDialogOpen(false)}>
            Cancel
          </Button>
          <Button variant="contained">
            {selectedRole ? 'Update' : 'Create'}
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