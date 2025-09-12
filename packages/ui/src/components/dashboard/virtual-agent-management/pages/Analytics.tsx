// @ts-nocheck
'use client';
import React, { useState, useEffect } from 'react';
import Box from '@mui/material/Box';
import { Grid } from '@mui/material';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import Snackbar from '@mui/material/Snackbar';
import {
  Add,
  TrendingUp,
  TrendingDown,
  CheckCircle,
  Error,
  Schedule,
} from '@mui/icons-material';
import {
  DashboardHeader,
  SectionContainer,
  FunnelChart,
  DataTable,
  LineChart,
  SearchableLogViewer,
  StatusBadge,
} from '../components/common';
import { useUser } from '../context/UserContext';
import {
  FunnelStage,
  IntentPerformance,
  SentimentDataPoint,
  ConversationLog,
  fetchFunnelData,
  fetchIntentPerformance,
  fetchSentimentTrends,
  fetchConversationLogs,
} from './demo-data/analyticsData';

const Analytics: React.FC = () => {
  const { userRole, hasPermission } = useUser();
  const [funnelData, setFunnelData] = useState<FunnelStage[]>([]);
  const [intentData, setIntentData] = useState<IntentPerformance[]>([]);
  const [sentimentData, setSentimentData] = useState<SentimentDataPoint[]>([]);
  const [conversationLogs, setConversationLogs] = useState<ConversationLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState<Date | null>(new Date(Date.now() - 14 * 24 * 60 * 60 * 1000));
  const [endDate, setEndDate] = useState<Date | null>(new Date());
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');

  useEffect(() => {
    const loadData = async () => {
      try {
        const [funnel, intent, sentiment, logs] = await Promise.all([
          fetchFunnelData(),
          fetchIntentPerformance(),
          fetchSentimentTrends(),
          fetchConversationLogs(),
        ]);

        setFunnelData(funnel);
        setIntentData(intent);
        setSentimentData(sentiment);
        setConversationLogs(logs);
      } catch (error) {
        console.error('Error loading analytics data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  // Prepare data for charts
  const funnelChartData = funnelData.map(stage => ({
    stage: stage.stage,
    percentage: stage.percentage,
    count: stage.count,
    dropoff: stage.dropoff,
  }));

  const sentimentChartData = sentimentData.map(point => ({
    date: new Date(point.date).toLocaleDateString(),
    positive: point.positive,
    negative: point.negative,
    neutral: point.neutral,
  }));

  // Prepare intent performance table columns
  const intentColumns = [
    {
      field: 'intentName',
      headerName: 'Intent Name',
      width: 200,
      flex: 1,
    },
    {
      field: 'frequency',
      headerName: 'Frequency',
      width: 120,
      type: 'number',
    },
    {
      field: 'accuracyRate',
      headerName: 'Accuracy Rate',
      width: 140,
      type: 'number',
      valueFormatter: (params: any) => `${params.value}%`,
    },
    {
      field: 'resolutionRate',
      headerName: 'Resolution Rate',
      width: 150,
      type: 'number',
      valueFormatter: (params: any) => `${params.value}%`,
    },
    {
      field: 'avgResponseTime',
      headerName: 'Avg Response (s)',
      width: 150,
      type: 'number',
      valueFormatter: (params: any) => `${params.value}s`,
    },
  ];

  // Prepare conversation logs for SearchableLogViewer
  const conversationLogItems = conversationLogs.map(log => ({
    id: log.id,
    title: `${log.status.toUpperCase()} - ${new Date(log.timestamp).toLocaleString()}`,
    subtitle: `Duration: ${log.duration}s | User: ${log.userId}`,
    content: log.snippet,
    expandedContent: log.fullTranscript,
    tags: log.tags,
    metadata: {
      sentiment: log.sentiment,
      status: log.status,
      duration: log.duration,
    },
  }));

  const handleAddToTrainingData = (logId: string) => {
    setSnackbarMessage(`Conversation ${logId} added to training data`);
    setSnackbarOpen(true);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'success';
      case 'escalated': return 'warning';
      case 'abandoned': return 'error';
      default: return 'default';
    }
  };

  const getSentimentColor = (sentiment: string) => {
    switch (sentiment) {
      case 'positive': return 'success';
      case 'negative': return 'error';
      case 'neutral': return 'default';
      default: return 'default';
    }
  };

  return (
    <Box sx={{ width: '100%', maxWidth: 1400, mx: 'auto' }}>
      <DashboardHeader
        title="Performance Analytics"
        description="Deep-dive analytics to understand and improve virtual agent performance"
        startDate={startDate}
        endDate={endDate}
        onStartDateChange={setStartDate}
        onEndDateChange={setEndDate}
      />

      <Grid container spacing={3} sx={{ mt: 2 }}>
        {/* Funnel Analysis - Top Left */}
        <Grid item xs={12} md={6}>
          <SectionContainer
            title="Conversation Funnel"
            subtitle="Track conversation flow and identify drop-off points"
            spacing="standard"
          >
            <FunnelChart
              data={funnelChartData}
              title=""
              height={300}
              spacing="standard"
            />
            <Box sx={{ mt: 2, display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              {funnelData.map((stage, index) => (
                <Chip
                  key={stage.stage}
                  label={`${stage.stage}: ${stage.count} (${stage.percentage}%)`}
                  size="small"
                  color={index === funnelData.length - 1 ? 'primary' : 'default'}
                  variant={index === funnelData.length - 1 ? 'filled' : 'outlined'}
                />
              ))}
            </Box>
          </SectionContainer>
        </Grid>

        {/* Intent Performance - Top Right */}
        <Grid item xs={12} md={6}>
          {hasPermission('view_intent_performance') ? (
            <SectionContainer
              title="Intent Performance"
              subtitle="Performance metrics for each user intent"
              spacing="standard"
            >
              {loading ? (
                <Box sx={{ height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Typography variant="body2" color="text.secondary">
                    Loading intent performance data...
                  </Typography>
                </Box>
              ) : (
                <DataTable
                  rows={intentData}
                  columns={intentColumns}
                  loading={false}
                  pageSize={5}
                  pageSizeOptions={[5, 10]}
                  spacing="standard"
                />
              )}
            </SectionContainer>
          ) : (
            <SectionContainer
              title="Intent Performance"
              subtitle="Performance metrics for each user intent"
              spacing="standard"
            >
              <Alert severity="info">
                Intent performance data is only visible to Virtual Agent Managers.
              </Alert>
            </SectionContainer>
          )}
        </Grid>

        {/* Sentiment Trend Analysis - Bottom Left */}
        <Grid item xs={12} md={6}>
          {hasPermission('view_sentiment_analysis') ? (
            <SectionContainer
              title="Sentiment Over Time"
              subtitle="Track customer sentiment trends across conversations"
              spacing="standard"
            >
              <LineChart
                data={sentimentChartData}
                xAxis={[{ dataKey: 'date', scaleType: 'band' }]}
                series={[
                  { dataKey: 'positive', label: 'Positive', color: '#4caf50' },
                  { dataKey: 'negative', label: 'Negative', color: '#f44336' },
                  { dataKey: 'neutral', label: 'Neutral', color: '#9e9e9e' },
                ]}
                title=""
                height={300}
                spacing="standard"
              />
            </SectionContainer>
          ) : (
            <SectionContainer
              title="Sentiment Over Time"
              subtitle="Track customer sentiment trends across conversations"
              spacing="standard"
            >
              <Alert severity="info">
                Sentiment analysis is only visible to Ops Managers and Supervisors.
              </Alert>
            </SectionContainer>
          )}
        </Grid>

        {/* Conversation Logs - Bottom Right */}
        <Grid item xs={12} md={6}>
          {hasPermission('view_conversation_logs') ? (
            <SectionContainer
              title="Conversation Logs"
              subtitle="Review and analyze conversation transcripts"
              spacing="standard"
            >
              <SearchableLogViewer
                logs={conversationLogItems}
                searchPlaceholder="Search conversations..."
                spacing="standard"
                renderLogItem={(log) => (
                  <Box sx={{ width: '100%' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                      <StatusBadge
                        status={log.metadata.status}
                        spacing="compact"
                      />
                      <StatusBadge
                        status={log.metadata.sentiment}
                        spacing="compact"
                      />
                      <Typography variant="caption" color="text.secondary">
                        {log.metadata.duration}s
                      </Typography>
                    </Box>
                    <Typography variant="body2" sx={{ mb: 1 }}>
                      {log.content}
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                      {log.tags.map((tag) => (
                        <Chip
                          key={tag}
                          label={tag}
                          size="small"
                          variant="outlined"
                        />
                      ))}
                    </Box>
                    <Button
                      size="small"
                      startIcon={<Add />}
                      onClick={() => handleAddToTrainingData(log.id)}
                      sx={{ mt: 1 }}
                    >
                      Add to Training Data
                    </Button>
                  </Box>
                )}
              />
            </SectionContainer>
          ) : (
            <SectionContainer
              title="Conversation Logs"
              subtitle="Review and analyze conversation transcripts"
              spacing="standard"
            >
              <Alert severity="info">
                Conversation logs are only visible to Virtual Agent Managers.
              </Alert>
            </SectionContainer>
          )}
        </Grid>
      </Grid>

      <Snackbar
        open={snackbarOpen}
        autoHideDuration={3000}
        onClose={() => setSnackbarOpen(false)}
        message={snackbarMessage}
      />
    </Box>
  );
};

export default Analytics; 