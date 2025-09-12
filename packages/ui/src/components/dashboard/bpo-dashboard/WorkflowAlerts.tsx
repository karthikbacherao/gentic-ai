// @ts-nocheck
import React from 'react';
import { Box, Grid, Paper, Typography, Table, TableHead, TableRow, TableCell, TableBody, Chip, Stack } from '@mui/material';
import { alertsData, ruleConfigData, remediationTrackerData } from './demo-data/alertsData';

const WorkflowAlerts: React.FC = () => {
  return (
    <Box>
      <Typography variant="subtitle1" sx={{ mb: 2 }}>Automated Workflow & Alert Management</Typography>
      <Grid container spacing={2}>
        {/* Active Alerts Table */}
        <Grid size={{ xs: 12, md: 4 }}>
          <Paper sx={{ p: 2, mb: 2 }}>
            <Typography variant="subtitle2">Active Alerts</Typography>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Type</TableCell>
                  <TableCell>Event</TableCell>
                  <TableCell>Affected</TableCell>
                  <TableCell>Time</TableCell>
                  <TableCell>Severity</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {alertsData.map((a) => (
                  <TableRow key={a.alertId}>
                    <TableCell>{a.alertType}</TableCell>
                    <TableCell>{a.event}</TableCell>
                    <TableCell>{a.affected.join(', ')}</TableCell>
                    <TableCell>{a.timestamp}</TableCell>
                    <TableCell><Chip label={a.severity} color={a.severity === 'high' ? 'error' : a.severity === 'medium' ? 'warning' : 'default'} size="small" /></TableCell>
                    <TableCell>{a.status}</TableCell>
                    <TableCell>{a.actions.map((act) => <Chip key={act} label={act} size="small" sx={{ mr: 0.5 }} />)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Paper>
        </Grid>
        {/* Rule Config Table */}
        <Grid size={{ xs: 12, md: 4 }}>
          <Paper sx={{ p: 2, mb: 2 }}>
            <Typography variant="subtitle2">Rule Configuration</Typography>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Trigger</TableCell>
                  <TableCell>Action</TableCell>
                  <TableCell>Enabled</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {ruleConfigData.map((r) => (
                  <TableRow key={r.ruleId}>
                    <TableCell>{r.trigger}</TableCell>
                    <TableCell>{r.action}</TableCell>
                    <TableCell>{r.enabled ? <Chip label="On" color="success" size="small" /> : <Chip label="Off" color="default" size="small" />}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Paper>
        </Grid>
        {/* Remediation Tracker Table */}
        <Grid size={{ xs: 12, md: 4 }}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="subtitle2">Remediation Tracker</Typography>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Action</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Time</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {remediationTrackerData.map((rm) => (
                  <TableRow key={rm.remediationId}>
                    <TableCell>{rm.action}</TableCell>
                    <TableCell><Chip label={rm.status} color={rm.status === 'success' ? 'success' : 'error'} size="small" /></TableCell>
                    <TableCell>{rm.timestamp}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
};

export default WorkflowAlerts; 