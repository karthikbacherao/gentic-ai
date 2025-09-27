// @ts-nocheck
import React from 'react';
import { Box, Grid, Paper, Typography, Table, TableHead, TableRow, TableCell, TableBody, Chip, Stack } from '@mui/material';
import { agentPerformanceData } from './demo-data/agentPerformanceData';

const AgentDeepDive: React.FC = () => {
  const coachingAgents = agentPerformanceData.filter(a => a.coachingOpportunity);
  return (
    <Box>
      <Typography variant="subtitle1" sx={{ mb: 2 }}>Agent & Interaction Deep Dive</Typography>
      <Grid container spacing={2}>
        <Grid size={{ xs: 12 }}>
          <Paper sx={{ p: 2, mb: 2 }}>
            <Typography variant="subtitle2">Agent Performance Table</Typography>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Name</TableCell>
                  <TableCell>Team</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>AHT</TableCell>
                  <TableCell>CSAT</TableCell>
                  <TableCell>FCR</TableCell>
                  <TableCell>Escalation %</TableCell>
                  <TableCell>Adherence %</TableCell>
                  <TableCell>Quality</TableCell>
                  <TableCell>Coaching</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {agentPerformanceData.map((a) => (
                  <TableRow key={a.agentId}>
                    <TableCell>{a.name}</TableCell>
                    <TableCell>{a.team}</TableCell>
                    <TableCell>{a.status}</TableCell>
                    <TableCell>{a.aht}</TableCell>
                    <TableCell>{a.csat ?? '-'}</TableCell>
                    <TableCell>{a.fcr ?? '-'}</TableCell>
                    <TableCell>{a.escalationRate ?? '-'}</TableCell>
                    <TableCell>{a.adherence ?? '-'}</TableCell>
                    <TableCell>{a.qualityScore ?? '-'}</TableCell>
                    <TableCell>{a.coachingOpportunity ? <Chip label="Coach" color="warning" size="small" /> : ''}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12 }}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="subtitle2">AI-Driven Coaching Recommendations</Typography>
            <Stack direction="row" spacing={2} sx={{ flexWrap: 'wrap' }}>
              {coachingAgents.map((a) => (
                <Paper key={a.agentId} sx={{ p: 1, minWidth: 180, border: '2px solid', borderColor: 'warning.main' }}>
                  <Typography variant="subtitle2">{a.name}</Typography>
                  <Typography variant="caption">Team: {a.team}</Typography><br />
                  <Typography variant="caption">AHT: {a.aht}</Typography><br />
                  <Typography variant="caption">CSAT: {a.csat}</Typography><br />
                  <Chip label="Coaching Opportunity" color="warning" size="small" sx={{ mt: 1 }} />
                  {/* Example coaching points for demo */}
                  <Box sx={{ mt: 1 }}>
                    <Typography variant="caption" color="text.secondary">AI Suggestion: Improve active listening, reduce dead air time.</Typography>
                  </Box>
                </Paper>
              ))}
            </Stack>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
};

export default AgentDeepDive; 