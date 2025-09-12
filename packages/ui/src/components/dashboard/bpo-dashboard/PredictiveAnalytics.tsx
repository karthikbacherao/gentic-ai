// @ts-nocheck
'use client';
import { useEffect } from 'react';
import { Box, Grid, Paper, Typography, Chip, Stack, LinearProgress } from '@mui/material';
import { forecastData, anomalyData, sentimentTrends, churnRisk } from './demo-data/predictiveData';

const PredictiveAnalytics: React.FC = () => {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null; // Or return a <Skeleton />

  return (
    <Box>
      <Grid container spacing={2}>
        {/* Forecast Chart */}
        <Grid size={{ xs: 12 }}>
          <Paper sx={{ p: 2, mb: 2 }}>
            <Typography variant="subtitle1">Queue Volume & Staffing Forecast</Typography>
            <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-end', mt: 2 }}>
              {forecastData.callVolume.map((v, i) => (
                <Box key={i} sx={{ textAlign: 'center' }}>
                  <Box sx={{ height: v, width: 16, bgcolor: 'primary.main', mb: 0.5, borderRadius: 1, display: 'inline-block' }} />
                  <Typography variant="caption">{forecastData.labels[i]}</Typography>
                </Box>
              ))}
            </Box>
            <Typography variant="caption" color="text.secondary">Recommended Staffing: {forecastData.recommendedStaffing.join(', ')}</Typography>
          </Paper>
        </Grid>
        {/* Anomaly Detection */}
        <Grid size={{ xs: 12 }}>
          <Paper sx={{ p: 2, mb: 2 }}>
            <Typography variant="subtitle1">Agent Performance Anomaly Detection</Typography>
            <Stack direction="row" spacing={2} sx={{ flexWrap: 'wrap' }}>
              {anomalyData.map((a) => (
                <Paper key={a.agentId} sx={{ p: 1, minWidth: 120, border: '2px solid', borderColor: a.status === 'optimal' ? 'success.main' : a.status === 'needs_attention' ? 'warning.main' : 'error.main' }}>
                  <Typography variant="subtitle2">{a.agentId}</Typography>
                  <Typography variant="caption">AHT: {a.aht}s</Typography><br />
                  <Typography variant="caption">CSAT: {a.csat}%</Typography><br />
                  <Typography variant="caption">Interactions: {a.interactions}</Typography><br />
                  <Chip label={a.status.replace('_', ' ')} color={a.status === 'optimal' ? 'success' : a.status === 'needs_attention' ? 'warning' : 'error'} size="small" />
                </Paper>
              ))}
            </Stack>
          </Paper>
        </Grid>
        {/* Sentiment & Issue Trends */}
        <Grid size={{ xs: 12 }}>
          <Paper sx={{ p: 2, mb: 2 }}>
            <Typography variant="subtitle1">Sentiment & Issue Trends</Typography>
            <Box sx={{ mb: 1 }}>
              {sentimentTrends.wordCloud.map((w) => (
                <Chip key={w.word} label={`${w.word} (${w.count})`} sx={{ m: 0.5 }} />
              ))}
            </Box>
            <Box>
              {sentimentTrends.topIssues.map((issue) => (
                <Typography key={issue.issue} variant="body2">{issue.issue}: {issue.count}</Typography>
              ))}
            </Box>
          </Paper>
        </Grid>
        {/* Churn Risk */}
        <Grid size={{ xs: 12 }}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="subtitle1">Customer Churn Risk</Typography>
            <Stack spacing={1}>
              {churnRisk.map((c) => (
                <Paper key={c.customerId} sx={{ p: 1, display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Box sx={{ minWidth: 60 }}>
                    <Typography variant="subtitle2">{c.customerId}</Typography>
                    <Typography variant="caption" color="text.secondary">{c.lastInteraction}</Typography>
                  </Box>
                  <Box sx={{ flexGrow: 1 }}>
                    <Typography variant="caption">{c.reason}</Typography>
                    <LinearProgress variant="determinate" value={c.riskScore} sx={{ height: 8, borderRadius: 2, mt: 0.5 }} color={c.riskScore > 85 ? 'error' : c.riskScore > 75 ? 'warning' : 'success'} />
                  </Box>
                  <Chip label={`Risk: ${c.riskScore}`} color={c.riskScore > 85 ? 'error' : c.riskScore > 75 ? 'warning' : 'success'} size="small" />
                </Paper>
              ))}
            </Stack>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
};

export default PredictiveAnalytics; 