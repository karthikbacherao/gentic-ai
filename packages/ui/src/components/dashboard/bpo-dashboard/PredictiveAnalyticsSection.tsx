// @ts-nocheck
import React from 'react';
import { Box, Grid, Paper, Typography, Chip, Stack, LinearProgress } from '@mui/material';
import { forecastData, anomalyData, sentimentTrends, churnRisk } from './demo-data/predictiveData';
import { LineChart, ScatterChart, BarChart } from '@mui/x-charts';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';

const statusColors = {
  optimal: 'success',
  needs_attention: 'warning',
  critical: 'error',
};

export default function PredictiveAnalyticsSection() {
  return (
    <Box sx={{ mb: 4 }}>
      <Typography component="h2" variant="h6" sx={{ mb: 2 }}>
        Predictive Analytics & Anomaly Detection
      </Typography>
      <Grid container spacing={2} columns={12}>
        {/* Queue Volume & Staffing Needs */}
        <Grid item xs={12} md={6}>
          <Card variant="outlined" sx={{ width: '100%' }}>
            <CardContent>
              <Typography component="h2" variant="subtitle2" gutterBottom>
                Queue Volume & Staffing Forecast
              </Typography>
              <Stack sx={{ justifyContent: 'space-between' }}>
                <Stack direction="row" sx={{ alignItems: 'center', gap: 1 }}>
                  <Typography variant="h4" component="p">
                    {forecastData.callVolume.reduce((a, b) => a + b, 0).toLocaleString()}
                  </Typography>
                  <Chip size="small" color="warning" label="AI" />
                </Stack>
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                  Forecasted call & chat volume, recommended staffing
                </Typography>
              </Stack>
              <LineChart
                series={[
                  { data: forecastData.callVolume, label: 'Call Volume' },
                  { data: forecastData.chatVolume, label: 'Chat Volume' },
                  { data: forecastData.recommendedStaffing, label: 'Recommended Staffing', yAxisId: 'staffing' },
                ]}
                xAxis={[{ scaleType: 'point', data: forecastData.labels }]}
                yAxis={[{}, { id: 'staffing', label: 'Staffing', position: 'right' }]}
                height={250}
                width={520}
              />
              <Typography variant="caption" color="text.secondary">
                <Chip label="AI: Potential Understaffing Alert" color="warning" size="small" sx={{ mr: 1 }} />
                Suggest: Overtime, skill-based routing
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        {/* Agent Performance Anomaly Detection */}
        <Grid item xs={12} md={6}>
          <Card variant="outlined" sx={{ width: '100%' }}>
            <CardContent>
              <Typography component="h2" variant="subtitle2" gutterBottom>
                Agent Performance Anomaly Detection
              </Typography>
              <Stack sx={{ justifyContent: 'space-between' }}>
                <Stack direction="row" sx={{ alignItems: 'center', gap: 1 }}>
                  <Typography variant="h4" component="p">
                    {anomalyData.length}
                  </Typography>
                  <Chip size="small" color="error" label="AI" />
                </Stack>
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                  Agents flagged for anomaly in AHT/CSAT
                </Typography>
              </Stack>
              <ScatterChart
                series={[
                  {
                    data: anomalyData.map(a => ({ x: a.aht, y: a.csat, size: a.interactions, color: statusColors[a.status] })),
                    label: 'Agents',
                    valueFormatter: ({ x, y }) => `AHT: ${x}, CSAT: ${y}`,
                  },
                ]}
                xAxis={[{ label: 'AHT (s)' }]}
                yAxis={[{ label: 'CSAT (%)' }]}
                height={250}
                width={520}
              />
              <Typography variant="caption" color="text.secondary">
                <Chip label="AI: Flagged Anomalies" color="error" size="small" />
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        {/* Sentiment Analysis & Issue Trends */}
        <Grid item xs={12} md={6}>
          <Card variant="outlined" sx={{ width: '100%' }}>
            <CardContent>
              <Typography component="h2" variant="subtitle2" gutterBottom>
                Sentiment & Issue Trends
              </Typography>
              <Stack sx={{ justifyContent: 'space-between' }}>
                <Stack direction="row" sx={{ alignItems: 'center', gap: 1 }}>
                  <Typography variant="h4" component="p">
                    {sentimentTrends.wordCloud.length}
                  </Typography>
                  <Chip size="small" color="warning" label="AI" />
                </Stack>
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                  Top issues and sentiment word cloud
                </Typography>
              </Stack>
              <Box sx={{ mb: 1, display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {sentimentTrends.wordCloud.map((w) => (
                  <Chip key={w.word} label={`${w.word} (${w.count})`} sx={{ m: 0.5 }} />
                ))}
              </Box>
              <BarChart
                series={[{
                  data: sentimentTrends.topIssues.map(i => i.count),
                  label: 'Issues',
                }]}
                xAxis={[{ scaleType: 'band', data: sentimentTrends.topIssues.map(i => i.issue) }]}
                height={160}
                width={1000}
                hideLegend
              />
              <Typography variant="caption" color="text.secondary">
                <Chip label="AI: Emerging Issue Alert" color="warning" size="small" />
                Recommend: Training refresh, KB update
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        {/* Predictive Customer Churn Risk */}
        <Grid item xs={12} md={6}>
          <Card variant="outlined" sx={{ width: 1100 }}>
            <CardContent>
              <Typography component="h2" variant="subtitle2" gutterBottom>
                Customer Churn Risk
              </Typography>
              <Stack sx={{ justifyContent: 'space-between' }}>
                <Stack direction="row" sx={{ alignItems: 'center', gap: 1 }}>
                  <Typography variant="h4" component="p">
                    {churnRisk.length}
                  </Typography>
                  <Chip size="small" color="info" label="AI" />
                </Stack>
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                  Customers at risk of churn
                </Typography>
              </Stack>
              <Stack spacing={1} sx={{ mt: 2 }}>
                {churnRisk.map((c) => (
                  <Card key={c.customerId} variant="outlined" sx={{ p: 1, display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Box sx={{ minWidth: 60 }}>
                      <Typography variant="subtitle2">{c.customerId}</Typography>
                      <Typography variant="caption" color="text.secondary">{c.lastInteraction}</Typography>
                    </Box>
                    <Box sx={{ flexGrow: 1 }}>
                      <Typography variant="caption">{c.reason}</Typography>
                      <LinearProgress variant="determinate" value={c.riskScore} sx={{ height: 8, borderRadius: 2, mt: 0.5 }} color={c.riskScore > 85 ? 'error' : c.riskScore > 75 ? 'warning' : 'success'} />
                    </Box>
                    <Chip label={`Risk: ${c.riskScore}`} color={c.riskScore > 85 ? 'error' : c.riskScore > 75 ? 'warning' : 'success'} size="small" />
                    <Chip label="AI: Proactive Outreach" color="info" size="small" />
                  </Card>
                ))}
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
} 