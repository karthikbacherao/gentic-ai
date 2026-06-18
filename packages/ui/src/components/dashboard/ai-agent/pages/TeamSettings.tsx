// @ts-nocheck
"use client";

import React from 'react';
import { useRouter } from 'next/navigation';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Button,
  Avatar,
  Chip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Alert,
  AlertTitle,
} from '@mui/material';
import {
  Add,
  Edit,
  Delete,
  Person,
  AdminPanelSettings,
  Security,
  Group,
} from '@mui/icons-material';
import { DataGrid, GridColDef } from '@mui/x-data-grid';

const dataGridNoWrapSx = {
  border: 'none',
  '& .MuiDataGrid-cell': {
    borderBottom: '1px solid',
    borderColor: 'divider',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  '& .MuiDataGrid-columnHeaderTitle': {
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
};

interface TeamSettingsProps {
  variant?: 'standard' | 'compact' | 'dense';
}

interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'manager' | 'editor' | 'viewer';
  status: 'active' | 'invited' | 'suspended';
  lastActive: string;
  avatar?: string;
}

const mockTeamMembers: TeamMember[] = [
  {
    id: '1',
    name: 'John Doe',
    email: 'john.doe@example.com',
    role: 'admin',
    status: 'active',
    lastActive: '2 minutes ago',
    avatar: '/static/images/avatar/1.jpg',
  },
  {
    id: '2',
    name: 'Jane Smith',
    email: 'jane.smith@example.com',
    role: 'manager',
    status: 'active',
    lastActive: '1 hour ago',
    avatar: '/static/images/avatar/2.jpg',
  },
  {
    id: '3',
    name: 'Mike Johnson',
    email: 'mike.johnson@example.com',
    role: 'editor',
    status: 'active',
    lastActive: '3 hours ago',
    avatar: '/static/images/avatar/3.jpg',
  },
  {
    id: '4',
    name: 'Sarah Wilson',
    email: 'sarah.wilson@example.com',
    role: 'viewer',
    status: 'invited',
    lastActive: 'Never',
  },
];

const rolePermissions = {
  admin: {
    description: 'Full access to all features and settings',
    permissions: ['Manage team members', 'Configure agents', 'Access analytics', 'Manage billing', 'Security settings'],
  },
  manager: {
    description: 'Can manage agents and view analytics',
    permissions: ['Configure agents', 'Access analytics', 'Manage workflows'],
  },
  editor: {
    description: 'Can edit agents and basic configurations',
    permissions: ['Configure agents', 'Edit workflows', 'View analytics'],
  },
  viewer: {
    description: 'Read-only access to agents and analytics',
    permissions: ['View agents', 'View analytics', 'View reports'],
  },
};

export default function TeamSettings({ variant = 'standard' }: TeamSettingsProps) {
  const spacing = variant === 'compact' ? 2 : variant === 'dense' ? 1 : 3;
  const router = useRouter();
  const [teamMembers, setTeamMembers] = React.useState<TeamMember[]>(mockTeamMembers);
  const [showInviteDialog, setShowInviteDialog] = React.useState(false);
  const [inviteData, setInviteData] = React.useState({
    email: '',
    role: 'viewer' as TeamMember['role'],
  });

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'admin': return 'error';
      case 'manager': return 'warning';
      case 'editor': return 'info';
      case 'viewer': return 'default';
      default: return 'default';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'success';
      case 'invited': return 'warning';
      case 'suspended': return 'error';
      default: return 'default';
    }
  };

  const handleInviteMember = () => {
    const newMember: TeamMember = {
      id: Date.now().toString(),
      name: inviteData.email.split('@')[0],
      email: inviteData.email,
      role: inviteData.role,
      status: 'invited',
      lastActive: 'Never',
    };
    setTeamMembers(prev => [...prev, newMember]);
    setInviteData({ email: '', role: 'viewer' });
    setShowInviteDialog(false);
  };

  const handleRemoveMember = (id: string) => {
    setTeamMembers(prev => prev.filter(member => member.id !== id));
  };

  const teamMembersColumns: GridColDef[] = [
    {
      field: 'name',
      headerName: 'Name',
      width: 200,
      renderCell: (params) => (
        <Box sx={{ display: 'flex', alignItems: 'center', minWidth: 0, overflow: 'hidden' }}>
          <Avatar src={params.row.avatar} sx={{ mr: 2, width: 32, height: 32, flexShrink: 0 }}>
            {params.row.name.charAt(0)}
          </Avatar>
          <Box sx={{ minWidth: 0, overflow: 'hidden' }}>
            <Typography variant="body2" noWrap sx={{ fontWeight: 500 }}>
              {params.value}
            </Typography>
            <Typography variant="caption" noWrap color="text.secondary" display="block">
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
          color={getRoleColor(params.value) as any}
          size="small"
          icon={params.value === 'admin' ? <AdminPanelSettings /> : <Person />}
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
          color={getStatusColor(params.value) as any}
          size="small"
        />
      ),
    },
    {
      field: 'lastActive',
      headerName: 'Last Active',
      width: 150,
      flex: 0,
    },
    {
      field: 'actions',
      headerName: 'Actions',
      width: 120,
      sortable: false,
      renderCell: (params) => (
        <Box sx={{ display: 'flex', gap: 0.5 }}>
          <IconButton size="small" title="Edit">
            <Edit />
          </IconButton>
          {params.row.role !== 'admin' && (
            <IconButton 
              size="small" 
              title="Remove"
              onClick={() => handleRemoveMember(params.row.id)}
            >
              <Delete />
            </IconButton>
          )}
        </Box>
      ),
    },
  ];

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' }, mx: 'auto', overflowX: 'hidden', p: spacing }}>
      <Typography variant="h4" gutterBottom sx={{ mb: spacing * 2 }}>
        Team Management
      </Typography>

      <Typography variant="body1" color="text.secondary" sx={{ mb: spacing * 3 }}>
        Manage team members, roles, and permissions for your organization.
      </Typography>

      <Grid container spacing={spacing} sx={{ width: '100%', overflowX: 'hidden' }}>
        {/* Team Members */}
        <Grid size={{ xs: 12, lg: 8 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: spacing * 2 }}>
                <Typography variant="h6">
                  Team Members
                </Typography>
                <Button
                  variant="contained"
                  startIcon={<Add />}
                  onClick={() => setShowInviteDialog(true)}
                >
                  Invite Member
                </Button>
              </Box>
              <DataGrid
                rows={teamMembers}
                columns={teamMembersColumns}
                initialState={{
                  pagination: {
                    paginationModel: { page: 0, pageSize: 10 },
                  },
                }}
                pageSizeOptions={[5, 10, 25]}
                disableRowSelectionOnClick
                sx={dataGridNoWrapSx}
              />
            </CardContent>
          </Card>
        </Grid>

        {/* Role Permissions */}
        <Grid size={{ xs: 12, lg: 4 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ mb: spacing * 2 }}>
                Role Permissions
              </Typography>
              {Object.entries(rolePermissions).map(([role, details]) => (
                <Box key={role} sx={{ mb: spacing * 2 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                    <Chip
                      label={role}
                      color={getRoleColor(role) as any}
                      size="small"
                      sx={{ mr: 1 }}
                    />
                    <Typography variant="body2" color="text.secondary">
                      {details.description}
                    </Typography>
                  </Box>
                  <Typography variant="caption" color="text.secondary">
                    {details.permissions.join(', ')}
                  </Typography>
                </Box>
              ))}
            </CardContent>
          </Card>
        </Grid>

        {/* Security Information */}
        <Grid size={{ xs: 12 }}>
          <Alert severity="info">
            <AlertTitle>Role-Based Access Control (RBAC)</AlertTitle>
            Team members have different levels of access based on their roles. 
            Admins have full access, while viewers have read-only permissions. 
            You can customize permissions for each role in the{' '}
            <Button 
              variant="text" 
              size="small" 
              onClick={() => router.push('/ai-agent/security/rbac')}
              sx={{ p: 0, minWidth: 'auto', textTransform: 'none' }}
            >
              Security settings
            </Button>.
          </Alert>
        </Grid>
      </Grid>

      {/* Invite Member Dialog */}
      <Dialog open={showInviteDialog} onClose={() => setShowInviteDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Invite Team Member</DialogTitle>
        <DialogContent>
          <Grid container spacing={spacing} sx={{ mt: 1 }}>
            <Grid size={{ xs: 12 }}>
              <TextField
                fullWidth
                label="Email Address"
                type="email"
                value={inviteData.email}
                onChange={(e) => setInviteData(prev => ({ ...prev, email: e.target.value }))}
                placeholder="Enter email address"
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <FormControl fullWidth>
                <InputLabel>Role</InputLabel>
                <Select
                  value={inviteData.role}
                  label="Role"
                  onChange={(e) => setInviteData(prev => ({ ...prev, role: e.target.value as TeamMember['role'] }))}
                >
                  <MenuItem value="viewer">Viewer</MenuItem>
                  <MenuItem value="editor">Editor</MenuItem>
                  <MenuItem value="manager">Manager</MenuItem>
                  <MenuItem value="admin">Admin</MenuItem>
                </Select>
              </FormControl>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowInviteDialog(false)}>Cancel</Button>
          <Button 
            variant="contained" 
            onClick={handleInviteMember}
            disabled={!inviteData.email}
          >
            Send Invitation
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
} 