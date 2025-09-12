// @ts-nocheck
import React from 'react';
import { Box, Grid, Typography, Paper, Stack, Chip } from '@mui/material';
import { kpiData } from './demo-data/kpiData';
import { agentStatusData } from './demo-data/agentStatusData';

const statusColors = {
  available: 'success',
  on_call: 'warning',
  wrap_up: 'info',
  break: 'error',
  offline: 'default',
};

const PerformanceOverview: React.FC = () => {
  return (
    <Box>
      {/* KPI Cards Row */}
      <Grid container spacing={2} sx={{ mb: 2 }}>
        {kpiData.map((kpi) => (
          <Grid key={kpi.key} size={{ xs: 12, sm: 6, md: 3 }}>
            <Paper sx={{ p: 2, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 1 }}>
              <Typography variant="subtitle2" color="text.secondary">{kpi.label}</Typography>
              <Stack direction="row" alignItems="center" spacing={1}>
                <Typography variant="h5">{kpi.value}</Typography>
                <Chip label={kpi.delta} color={kpi.trend === 'up' ? 'success' : kpi.trend === 'down' ? 'error' : 'default'} size="small" />
              </Stack>
              <Typography variant="caption" color="text.secondary">Target: {kpi.target}</Typography>
              {/* Simple sparkline using unicode block chars for demo */}
              <Box sx={{ fontSize: 12, color: 'primary.main', mt: 0.5 }}>
                {kpi.sparkline.map((v, i) => (
                  <span key={i}>{String.fromCharCode(9608)}</span>
                ))}
              </Box>
            </Paper>
          </Grid>
        ))}
      </Grid>
      {/* Agent Status Heatmap/Tile View */}
      <Box>
        <Typography variant="subtitle1" sx={{ mb: 1 }}>Live Agent Status & Availability</Typography>
        <Grid container spacing={1}>
          {agentStatusData.map((agent) => (
            <Grid key={agent.agentId} size={{ xs: 6, sm: 4, md: 2 }}>
              <Paper sx={{ p: 1, textAlign: 'center', bgcolor: 'background.paper', border: '2px solid', borderColor: (theme) => theme.palette[statusColors[agent.status]]?.main || theme.palette.grey[400] }}>
                <Typography variant="subtitle2">{agent.name}</Typography>
                <Chip label={agent.status.replace('_', ' ')} color={statusColors[agent.status] || 'default'} size="small" sx={{ mb: 0.5 }} />
                <Typography variant="caption">Time: {agent.timeInStatus}</Typography><br />
                <Typography variant="caption">AHT: {agent.currentAHT}</Typography>
                <Typography variant="caption" color="text.secondary">{agent.team}</Typography>
              </Paper>
            </Grid>
          ))}
        </Grid>
      </Box>
    </Box>
  );
};

export default PerformanceOverview; 