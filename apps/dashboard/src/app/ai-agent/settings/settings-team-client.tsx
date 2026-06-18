'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  Alert,
  AlertTitle,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  Grid,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Typography,
} from '@mui/material';
import {
  Add,
  AdminPanelSettings,
  Delete,
  Person,
} from '@mui/icons-material';
import { DataGrid, type GridColDef } from '@mui/x-data-grid';
import {
  genticTeamRolePermissions,
  genticTeamSettingsPage,
} from '@/cms/gentic-dashboard';
import { GENTIC_TEAM_ROLES, type GenticTeamMember, type GenticTeamRole } from '@/lib/gentic/settings/types';
import { useTeamOps } from '@/lib/gentic/settings/use-team-ops';
import { AIAgentDashboardSkeleton } from '@/lib/ui/loading-states';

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

type MemberRow = {
  id: string;
  name: string;
  email: string;
  role: string;
  status: 'active' | 'inactive';
  lastActive: string;
  isCurrentUser: boolean;
};

function isGenticTeamRole(role: string): role is GenticTeamRole {
  return (GENTIC_TEAM_ROLES as readonly string[]).includes(role);
}

function formatWhen(value: string): string {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleString();
}

function displayName(email: string): string {
  const local = email.split('@')[0] ?? email;
  return local.replace(/[._-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function mapMember(member: GenticTeamMember): MemberRow {
  return {
    id: member.id,
    name: displayName(member.email),
    email: member.email,
    role: member.role,
    status: member.isActive ? 'active' : 'inactive',
    lastActive: formatWhen(member.updatedAt),
    isCurrentUser: member.isCurrentUser,
  };
}

function getRoleColor(role: string): 'error' | 'warning' | 'info' | 'default' {
  switch (role) {
    case 'admin':
      return 'error';
    case 'manager':
      return 'warning';
    case 'editor':
      return 'info';
    case 'viewer':
      return 'default';
    default:
      return 'default';
  }
}

function getStatusColor(status: string): 'success' | 'default' {
  return status === 'active' ? 'success' : 'default';
}

export default function SettingsTeamClient() {
  const ops = useTeamOps();
  const [showInviteDialog, setShowInviteDialog] = React.useState(false);

  const rows = React.useMemo(() => ops.members.map(mapMember), [ops.members]);

  const handleInvite = async () => {
    const ok = await ops.invite();
    if (ok) {
      setShowInviteDialog(false);
    }
  };

  const columns = React.useMemo<GridColDef<MemberRow>[]>(
    () => [
      {
        field: 'name',
        headerName: 'Member',
        flex: 1,
        minWidth: 220,
        renderCell: (params) => (
          <Box sx={{ display: 'flex', alignItems: 'center', minWidth: 0, overflow: 'hidden' }}>
            <Avatar sx={{ mr: 2, width: 32, height: 32, flexShrink: 0 }}>
              {params.row.name.charAt(0)}
            </Avatar>
            <Box sx={{ minWidth: 0, overflow: 'hidden' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
                <Typography variant="body2" component="span" noWrap sx={{ fontWeight: 500 }}>
                  {params.value}
                </Typography>
                {params.row.isCurrentUser ? (
                  <Chip label="You" size="small" sx={{ flexShrink: 0 }} />
                ) : null}
              </Box>
              <Typography variant="caption" component="span" noWrap color="text.secondary" display="block">
                {params.row.email}
              </Typography>
            </Box>
          </Box>
        ),
      },
      {
        field: 'role',
        headerName: 'Role',
        width: 160,
        renderCell: (params) =>
          ops.canManageTeam &&
          params.row.status === 'active' &&
          !params.row.isCurrentUser &&
          isGenticTeamRole(String(params.value)) ? (
            <TextField
              select
              size="small"
              value={params.value}
              onChange={(e) => void ops.changeRole(params.row.id, e.target.value as GenticTeamRole)}
              sx={{ minWidth: 120 }}
              onClick={(e) => e.stopPropagation()}
            >
              {GENTIC_TEAM_ROLES.map((role) => (
                <MenuItem key={role} value={role}>
                  {role}
                </MenuItem>
              ))}
            </TextField>
          ) : (
            <Chip
              label={params.value}
              color={getRoleColor(String(params.value))}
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
          <Chip label={params.value} color={getStatusColor(String(params.value))} size="small" />
        ),
      },
      {
        field: 'lastActive',
        headerName: 'Last updated',
        width: 170,
      },
      {
        field: 'actions',
        headerName: 'Actions',
        width: 100,
        sortable: false,
        renderCell: (params) =>
          ops.canManageTeam && params.row.status === 'active' && !params.row.isCurrentUser ? (
            <IconButton
              size="small"
              title="Deactivate member"
              aria-label="Deactivate member"
              onClick={() => void ops.deactivate(params.row.id)}
            >
              <Delete fontSize="small" />
            </IconButton>
          ) : null,
      },
    ],
    [ops],
  );

  if (ops.authLoading || ops.loading) {
    return <AIAgentDashboardSkeleton />;
  }

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' }, mx: 'auto', overflowX: 'hidden' }}>
      <Typography variant="h4" gutterBottom sx={{ mb: 2 }}>
        {genticTeamSettingsPage.title}
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        {genticTeamSettingsPage.subtitle}
      </Typography>

      {ops.error ? (
        <Alert severity="error" sx={{ mb: 2 }}>
          {ops.error}
        </Alert>
      ) : null}

      {!ops.canManageTeam ? (
        <Alert severity="info" sx={{ mb: 3 }}>
          You have read-only team access. Contact a workspace admin to invite or change roles.
        </Alert>
      ) : null}

      <Grid container spacing={3} sx={{ width: '100%', overflowX: 'hidden' }}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Card>
            <CardContent>
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  mb: 2,
                  flexWrap: 'wrap',
                  gap: 1,
                }}
              >
                <Typography variant="h6">{genticTeamSettingsPage.membersCardTitle}</Typography>
                {ops.canManageTeam ? (
                  <Button
                    variant="contained"
                    startIcon={<Add />}
                    onClick={() => setShowInviteDialog(true)}
                  >
                    {genticTeamSettingsPage.inviteButtonLabel}
                  </Button>
                ) : null}
              </Box>
              <Box sx={{ height: Math.max(320, rows.length * 52 + 120) }}>
                <DataGrid
                  rows={rows}
                  columns={columns}
                  initialState={{
                    pagination: { paginationModel: { page: 0, pageSize: 10 } },
                  }}
                  pageSizeOptions={[5, 10, 25]}
                  disableRowSelectionOnClick
                  sx={dataGridNoWrapSx}
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ mb: 2 }}>
                {genticTeamSettingsPage.rolePermissionsTitle}
              </Typography>
              {(Object.entries(genticTeamRolePermissions) as [
                keyof typeof genticTeamRolePermissions,
                (typeof genticTeamRolePermissions)[keyof typeof genticTeamRolePermissions],
              ][]).map(([role, details]) => (
                  <Box key={role} sx={{ mb: 2 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', mb: 1, gap: 1 }}>
                      <Chip label={role} color={getRoleColor(role)} size="small" />
                    </Box>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
                      {details.description}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {details.permissions.join(' · ')}
                    </Typography>
                  </Box>
              ))}

            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12 }}>
          <Alert severity="info">
            <AlertTitle>{genticTeamSettingsPage.rbacAlertTitle}</AlertTitle>
            {genticTeamSettingsPage.rbacAlertBody}{' '}
            <Button
              component={Link}
              href="/security/rbac"
              variant="text"
              size="small"
              sx={{ p: 0, minWidth: 'auto', textTransform: 'none', verticalAlign: 'baseline' }}
            >
              {genticTeamSettingsPage.rbacLinkLabel}
            </Button>
            .
          </Alert>
        </Grid>
      </Grid>

      <Dialog
        open={showInviteDialog}
        onClose={() => setShowInviteDialog(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Invite team member</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2, mt: 0.5 }}>
            {genticTeamSettingsPage.inviteHelp}
          </Typography>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12 }}>
              <TextField
                fullWidth
                label="Email address"
                type="email"
                value={ops.inviteEmail}
                onChange={(e) => ops.setInviteEmail(e.target.value)}
                placeholder="teammate@company.com"
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <FormControl fullWidth>
                <InputLabel>Role</InputLabel>
                <Select
                  value={ops.inviteRole}
                  label="Role"
                  onChange={(e) => ops.setInviteRole(e.target.value as GenticTeamRole)}
                >
                  {GENTIC_TEAM_ROLES.map((role) => (
                    <MenuItem key={role} value={role}>
                      {role}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowInviteDialog(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={() => void handleInvite()}
            disabled={ops.inviting || !ops.inviteEmail.trim()}
          >
            {ops.inviting ? 'Inviting…' : 'Send invitation'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
