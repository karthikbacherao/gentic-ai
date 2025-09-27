// @ts-nocheck
import React, { useState } from 'react';
import { Box, Grid, Paper, Typography, Chip, Avatar, Tooltip, Modal, Stack, Button } from '@mui/material';
import { agentStatusData, agentPerformanceData } from './demo-data/agentStatusData';

const statusColors = {
  available: 'success',
  on_call: 'warning',
  wrap_up: 'info',
  break: 'error',
  offline: 'default',
};

function getAgentProfile(agentId) {
  return agentPerformanceData.find(a => a.agentId === agentId);
}

export default function AgentStatusHeatmap() {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(null);

  const handleOpen = (agent) => {
    setSelected(getAgentProfile(agent.agentId));
    setOpen(true);
  };
  const handleClose = () => setOpen(false);

  return (
    <Box>
      <Grid container spacing={2}>
        {agentStatusData.map((agent) => (
          <Grid key={agent.agentId} size={{ xs: 6, sm: 4, md: 2 }}>
            <Tooltip title={`Status: ${agent.status}\nAHT: ${agent.currentAHT}\nTeam: ${agent.team}`.replace(/\n/g, '\u000A')} arrow>
              <Paper
                sx={{
                  p: 2,
                  textAlign: 'center',
                  bgcolor: 'background.paper',
                  border: '2px solid',
                  borderColor: (theme) => theme.palette[statusColors[agent.status]]?.main || theme.palette.grey[400],
                  cursor: 'pointer',
                  transition: 'box-shadow 0.2s',
                  '&:hover': { boxShadow: 6 },
                }}
                onClick={() => handleOpen(agent)}
              >
                <Avatar sx={{ bgcolor: (theme) => theme.palette[statusColors[agent.status]]?.main || theme.palette.grey[400], mx: 'auto', mb: 1 }}>
                  {agent.name[0]}
                </Avatar>
                <Typography variant="subtitle2">{agent.name}</Typography>
                <Chip label={agent.status.replace('_', ' ')} color={statusColors[agent.status] || 'default'} size="small" sx={{ mb: 0.5 }} />
                <Typography variant="caption">Time: {agent.timeInStatus}</Typography><br />
                <Typography variant="caption">AHT: {agent.currentAHT}</Typography>
                <Typography variant="caption" color="text.secondary">{agent.team}</Typography>
              </Paper>
            </Tooltip>
          </Grid>
        ))}
      </Grid>
      {/* Agent Profile Modal */}
      <Modal open={open} onClose={handleClose}>
        <Box sx={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', bgcolor: 'background.paper', p: 4, borderRadius: 2, minWidth: 320, maxWidth: 400 }}>
          {selected && (
            <Stack spacing={2}>
              <Stack direction="row" spacing={2} alignItems="center">
                <Avatar sx={{ bgcolor: (theme) => theme.palette.success.main }}>{selected.name[0]}</Avatar>
                <Box>
                  <Typography variant="h6">{selected.name}</Typography>
                  <Typography variant="body2" color="text.secondary">{selected.team}</Typography>
                </Box>
              </Stack>
              <Typography variant="subtitle2">Status: {selected.status}</Typography>
              <Typography variant="body2">AHT: {selected.aht}</Typography>
              <Typography variant="body2">CSAT: {selected.csat}</Typography>
              <Typography variant="body2">FCR: {selected.fcr}</Typography>
              <Typography variant="body2">Escalation Rate: {selected.escalationRate}</Typography>
              <Typography variant="body2">Adherence: {selected.adherence}</Typography>
              <Typography variant="body2">Quality Score: {selected.qualityScore}</Typography>
              {selected.coachingOpportunity && (
                <Chip label="Coaching Opportunity" color="warning" />
              )}
              <Button variant="contained" color="primary">Assign Coaching</Button>
              <Button variant="outlined" color="primary">Send Feedback</Button>
            </Stack>
          )}
        </Box>
      </Modal>
    </Box>
  );
} 