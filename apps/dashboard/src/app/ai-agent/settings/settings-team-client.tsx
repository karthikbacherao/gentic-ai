// @ts-nocheck
'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Button from '@mui/material/Button';
import Alert from '@mui/material/Alert';
import Chip from '@mui/material/Chip';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Paper from '@mui/material/Paper';
import IconButton from '@mui/material/IconButton';
import Skeleton from '@mui/material/Skeleton';
import { Delete } from '@mui/icons-material';
import { genticTeamSettingsPage } from '@/cms/gentic-dashboard';
import { GENTIC_TEAM_ROLES } from '@/lib/gentic/settings/types';
import { useTeamOps } from '@/lib/gentic/settings/use-team-ops';

export default function SettingsTeamClient() {
  const ops = useTeamOps();

  if (ops.authLoading || ops.loading) {
    return (
      <Stack spacing={2}>
        <Skeleton variant="text" width={220} height={40} />
        <Skeleton variant="rounded" width="100%" height={240} />
      </Stack>
    );
  }

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1100px' } }}>
      <Typography variant="h4" gutterBottom>
        {genticTeamSettingsPage.title}
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        {genticTeamSettingsPage.subtitle}
      </Typography>

      {ops.error ? <Alert severity="error" sx={{ mb: 2 }}>{ops.error}</Alert> : null}

      {ops.canManageTeam ? (
        <Paper variant="outlined" sx={{ p: 2, mb: 3 }}>
          <Typography variant="h6" gutterBottom>
            Invite teammate
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {genticTeamSettingsPage.inviteHelp}
          </Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="flex-start">
            <TextField
              label="Email"
              type="email"
              value={ops.inviteEmail}
              onChange={(e) => ops.setInviteEmail(e.target.value)}
              sx={{ minWidth: 280, flex: 1 }}
            />
            <TextField
              select
              label="Role"
              value={ops.inviteRole}
              onChange={(e) => ops.setInviteRole(e.target.value)}
              sx={{ minWidth: 160 }}
            >
              {GENTIC_TEAM_ROLES.map((role) => (
                <MenuItem key={role} value={role}>
                  {role}
                </MenuItem>
              ))}
            </TextField>
            <Button
              variant="contained"
              onClick={() => void ops.invite()}
              disabled={ops.inviting || !ops.inviteEmail.trim()}
            >
              {ops.inviting ? 'Inviting…' : 'Invite'}
            </Button>
          </Stack>
        </Paper>
      ) : (
        <Alert severity="info" sx={{ mb: 3 }}>
          You have read-only team access. Contact a workspace admin to invite or change roles.
        </Alert>
      )}

      <TableContainer component={Paper} variant="outlined">
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Email</TableCell>
              <TableCell>Role</TableCell>
              <TableCell>Status</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {ops.members.map((member) => (
              <TableRow key={member.id} hover>
                <TableCell>
                  {member.email}
                  {member.isCurrentUser ? (
                    <Chip label="You" size="small" sx={{ ml: 1 }} />
                  ) : null}
                </TableCell>
                <TableCell>
                  {ops.canManageTeam && member.isActive && !member.isCurrentUser ? (
                    <TextField
                      select
                      size="small"
                      value={member.role}
                      onChange={(e) => void ops.changeRole(member.id, e.target.value)}
                      sx={{ minWidth: 120 }}
                    >
                      {GENTIC_TEAM_ROLES.map((role) => (
                        <MenuItem key={role} value={role}>
                          {role}
                        </MenuItem>
                      ))}
                    </TextField>
                  ) : (
                    member.role
                  )}
                </TableCell>
                <TableCell>
                  <Chip
                    label={member.isActive ? 'active' : 'inactive'}
                    size="small"
                    color={member.isActive ? 'success' : 'default'}
                  />
                </TableCell>
                <TableCell align="right">
                  {ops.canManageTeam && member.isActive && !member.isCurrentUser ? (
                    <IconButton
                      aria-label="Deactivate member"
                      onClick={() => void ops.deactivate(member.id)}
                      size="small"
                    >
                      <Delete fontSize="small" />
                    </IconButton>
                  ) : null}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}
