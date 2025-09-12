// @ts-nocheck
'use client';

import React, { useState, useEffect } from 'react';
import {
  Box,
  Grid,
  Typography,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Chip,
  IconButton,
  Alert,
  Divider,
  Paper,
  Stack,
} from '@mui/material';
import {
  Headphones,
  Warning,
  PlayArrow,
  Stop,
  Send,
  AccessTime,
  Person,
  Phone,
  TrendingUp,
  TrendingDown,
} from '@mui/icons-material';
import {
  DashboardHeader,
  KPICard,
  DataTable,
  StatusBadge,
  UserAvatar,
  SectionContainer,
} from '../components/common';
import {
  AgentStatus,
  LiveAlert,
  ActiveCall,
  WhisperMessage,
  fetchTeamKPIs,
  fetchAgentStatus,
  fetchLiveAlerts,
  fetchActiveCalls,
  fetchWhisperMessages,
} from './demo-data/supervisorData';

const SupervisorDashboard: React.FC = () => {
  const [teamKPIs, setTeamKPIs] = useState<any>({});
  const [agentStatus, setAgentStatus] = useState<AgentStatus[]>([]);
  const [liveAlerts, setLiveAlerts] = useState<LiveAlert[]>([]);
  const [activeCalls, setActiveCalls] = useState<ActiveCall[]>([]);
  const [loading, setLoading] = useState(true);
  const [whisperDialogOpen, setWhisperDialogOpen] = useState(false);
  const [selectedCall, setSelectedCall] = useState<ActiveCall | null>(null);
  const [whisperMessages, setWhisperMessages] = useState<WhisperMessage[]>([]);
  const [newWhisperMessage, setNewWhisperMessage] = useState('');
  const [alertDialogOpen, setAlertDialogOpen] = useState(false);
  const [selectedAlert, setSelectedAlert] = useState<LiveAlert | null>(null);

  // Load initial data
  useEffect(() => {
    const loadData = async () => {
      try {
        const [kpis, agents, alerts, calls] = await Promise.all([
          fetchTeamKPIs(),
          fetchAgentStatus(),
          fetchLiveAlerts(),
          fetchActiveCalls(),
        ]);

        setTeamKPIs(kpis);
        setAgentStatus(agents);
        setLiveAlerts(alerts);
        setActiveCalls(calls);
      } catch (error) {
        console.error('Error loading supervisor dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  // Simulate real-time updates
  useEffect(() => {
    const interval = setInterval(() => {
      // Update call durations
      setAgentStatus(prev => prev.map(agent => {
        if (agent.status === 'On Call' && agent.callDuration > 0) {
          return { ...agent, callDuration: agent.callDuration + 1 };
        }
        return agent;
      }));

      // Update active call durations
      setActiveCalls(prev => prev.map(call => ({
        ...call,
        duration: call.duration + 1,
      })));
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // Agent status table columns
  const agentStatusColumns = [
    {
      field: 'name',
      headerName: 'Agent',
      width: 200,
      flex: 1,
      renderCell: (params: any) => (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <UserAvatar name={params.row.name} image={params.row.avatar} size="small" />
          <Typography variant="body2">{params.row.name}</Typography>
        </Box>
      ),
    },
    {
      field: 'status',
      headerName: 'Status',
      width: 120,
      renderCell: (params: any) => (
        <StatusBadge status={params.row.status} spacing="compact" />
      ),
    },
    {
      field: 'callSentiment',
      headerName: 'Sentiment',
      width: 120,
      renderCell: (params: any) => (
        <StatusBadge status={params.row.callSentiment} spacing="compact" />
      ),
    },
    {
      field: 'callDuration',
      headerName: 'Duration',
      width: 120,
      renderCell: (params: any) => {
        if (params.row.status === 'On Call' && params.row.callDuration > 0) {
          const minutes = Math.floor(params.row.callDuration / 60);
          const seconds = params.row.callDuration % 60;
          return `${minutes}:${seconds.toString().padStart(2, '0')}`;
        }
        return '-';
      },
    },
    {
      field: 'customerName',
      headerName: 'Customer',
      width: 150,
      renderCell: (params: any) => params.row.customerName || '-',
    },
    {
      field: 'queueTime',
      headerName: 'Queue Time',
      width: 120,
      renderCell: (params: any) => {
        if (params.row.queueTime > 0) {
          const minutes = Math.floor(params.row.queueTime / 60);
          const seconds = params.row.queueTime % 60;
          return `${minutes}:${seconds.toString().padStart(2, '0')}`;
        }
        return '-';
      },
    },
  ];

  const handleListenIn = async (call: ActiveCall) => {
    setSelectedCall(call);
    setWhisperDialogOpen(true);
    
    // Load whisper messages for this call
    try {
      const messages = await fetchWhisperMessages(call.id);
      setWhisperMessages(messages);
    } catch (error) {
      console.error('Error loading whisper messages:', error);
    }
  };

  const handleSendWhisper = () => {
    if (newWhisperMessage.trim() && selectedCall) {
      const newMessage: WhisperMessage = {
        id: Date.now().toString(),
        timestamp: new Date().toISOString(),
        sender: 'supervisor',
        message: newWhisperMessage,
        type: 'coaching',
      };
      
      setWhisperMessages(prev => [...prev, newMessage]);
      setNewWhisperMessage('');
    }
  };

  const handleAlertClick = (alert: LiveAlert) => {
    setSelectedAlert(alert);
    setAlertDialogOpen(true);
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'error';
      case 'high': return 'warning';
      case 'medium': return 'info';
      case 'low': return 'success';
      default: return 'default';
    }
  };

  const formatDuration = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  return (
    <Box sx={{ width: '100%', maxWidth: 1400, mx: 'auto' }}>
      <DashboardHeader
        title="Live Team Operations"
        description="Real-time monitoring and intervention for agent performance"
      />

      <Grid container spacing={3} sx={{ mt: 2 }}>
        {/* Left Column - Team Performance Overview */}
        <Grid item xs={12} lg={8}>
          {/* AI-Enhanced KPIs */}
          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid item xs={12} sm={6} md={3}>
              <KPICard
                title="Average Handle Time"
                value={`${Math.floor(teamKPIs.aht / 60)}:${(teamKPIs.aht % 60).toString().padStart(2, '0')}`}
                trend="+2.3%"
                trendDirection="up"
                color="warning"
                icon={<AccessTime />}
                spacing="standard"
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <KPICard
                title="After-Call Work"
                value={`${Math.floor(teamKPIs.acw / 60)}:${(teamKPIs.acw % 60).toString().padStart(2, '0')}`}
                trend="-1.2%"
                trendDirection="down"
                color="success"
                icon={<TrendingDown />}
                spacing="standard"
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <KPICard
                title="First-Call Resolution"
                value={`${teamKPIs.fcr}%`}
                trend="+0.8%"
                trendDirection="up"
                color="success"
                icon={<TrendingUp />}
                spacing="standard"
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <KPICard
                title="Active Calls"
                value={teamKPIs.activeCalls?.toString() || '0'}
                trend="+2"
                trendDirection="up"
                color="primary"
                icon={<Phone />}
                spacing="standard"
              />
            </Grid>
          </Grid>

          {/* Agent Status Board */}
          <SectionContainer
            title="Agent Status Board"
            subtitle="Live agent status and performance monitoring"
            spacing="standard"
          >
            <DataTable
              rows={agentStatus}
              columns={agentStatusColumns}
              loading={loading}
              pageSize={8}
              pageSizeOptions={[8, 16]}
              spacing="standard"
            />
          </SectionContainer>
        </Grid>

        {/* Right Column - Live Interaction Monitoring */}
        <Grid item xs={12} lg={4}>
          <SectionContainer
            title="Monitoring & Alerts"
            subtitle="Real-time alerts and call monitoring"
            spacing="standard"
          >
            {/* Real-time Alerts Feed */}
            <Box sx={{ mb: 3 }}>
              <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                <Warning color="warning" />
                Live Alerts
              </Typography>
              <List dense>
                {liveAlerts.slice(0, 5).map((alert) => (
                  <ListItem
                    key={alert.id}
                    sx={{
                      border: '1px solid',
                      borderColor: 'divider',
                      borderRadius: 1,
                      mb: 1,
                      cursor: 'pointer',
                      '&:hover': { backgroundColor: 'action.hover' },
                    }}
                    onClick={() => handleAlertClick(alert)}
                  >
                    <ListItemIcon>
                      <Warning color={getSeverityColor(alert.severity) as any} />
                    </ListItemIcon>
                    <ListItemText
                      primary={
                        <React.Fragment>
                          <Typography variant="body2" component="span" sx={{ fontWeight: 500, mr: 1 }}>
                            {alert.alertType}
                          </Typography>
                          <Chip
                            label={alert.severity}
                            size="small"
                            color={getSeverityColor(alert.severity) as any}
                          />
                        </React.Fragment>
                      }
                      secondary={
                        <React.Fragment>
                          <Typography variant="caption" component="span" sx={{ display: 'block' }}>
                            {alert.agentName} • {new Date(alert.timestamp).toLocaleTimeString()}
                          </Typography>
                          <Typography variant="body2" component="span" sx={{ display: 'block', mt: 0.5 }}>
                            {alert.description}
                          </Typography>
                        </React.Fragment>
                      }
                    />
                  </ListItem>
                ))}
              </List>
            </Box>

            <Divider sx={{ my: 2 }} />

            {/* Silent Monitoring Feed */}
            <Box>
              <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                <Headphones color="primary" />
                Active Calls
              </Typography>
              <List dense>
                {activeCalls.map((call) => (
                  <ListItem
                    key={call.id}
                    sx={{
                      border: '1px solid',
                      borderColor: 'divider',
                      borderRadius: 1,
                      mb: 1,
                    }}
                  >
                    <ListItemIcon>
                      <StatusBadge status={call.sentiment} spacing="compact" />
                    </ListItemIcon>
                    <ListItemText
                      primary={
                        <React.Fragment>
                          <Typography variant="body2" component="span" sx={{ fontWeight: 500, mr: 1 }}>
                            {call.agentName}
                          </Typography>
                          <Chip label={call.queue} size="small" variant="outlined" />
                        </React.Fragment>
                      }
                      secondary={
                        <React.Fragment>
                          <Typography variant="caption" component="span" sx={{ display: 'block' }}>
                            {call.customerName} • {formatDuration(call.duration)}
                          </Typography>
                          <Typography variant="body2" component="span" sx={{ display: 'block', mt: 0.5 }}>
                            {call.transcript.substring(0, 60)}...
                          </Typography>
                        </React.Fragment>
                      }
                    />
                    <IconButton
                      size="small"
                      onClick={() => handleListenIn(call)}
                      sx={{ ml: 1 }}
                    >
                      <PlayArrow />
                    </IconButton>
                  </ListItem>
                ))}
              </List>
            </Box>
          </SectionContainer>
        </Grid>
      </Grid>

      {/* Whisper Coaching Dialog */}
      <Dialog
        open={whisperDialogOpen}
        onClose={() => setWhisperDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          Whisper Coaching - {selectedCall?.agentName} & {selectedCall?.customerName}
        </DialogTitle>
        <DialogContent>
          <Grid container spacing={2}>
            {/* Live Transcript */}
            <Grid item xs={12} md={8}>
              <Typography variant="h6" sx={{ mb: 2 }}>
                Live Transcript
              </Typography>
              <Paper
                variant="outlined"
                sx={{
                  p: 2,
                  height: 300,
                  overflow: 'auto',
                  backgroundColor: 'grey.50',
                }}
              >
                <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
                  {selectedCall?.transcript}
                </Typography>
              </Paper>
            </Grid>

            {/* Whisper Messages */}
            <Grid item xs={12} md={4}>
              <Typography variant="h6" sx={{ mb: 2 }}>
                Whisper Messages
              </Typography>
              <Box sx={{ height: 300, overflow: 'auto', mb: 2 }}>
                {whisperMessages.map((message) => (
                  <Box
                    key={message.id}
                    sx={{
                      mb: 1,
                      p: 1,
                      backgroundColor: message.sender === 'supervisor' ? 'primary.light' : 'grey.100',
                      borderRadius: 1,
                    }}
                  >
                    <Typography variant="caption" color="text.secondary">
                      {new Date(message.timestamp).toLocaleTimeString()}
                    </Typography>
                    <Typography variant="body2" sx={{ mt: 0.5 }}>
                      {message.message}
                    </Typography>
                  </Box>
                ))}
              </Box>

              {/* Send Whisper Message */}
              <Box sx={{ display: 'flex', gap: 1 }}>
                <TextField
                  fullWidth
                  size="small"
                  placeholder="Type whisper message..."
                  value={newWhisperMessage}
                  onChange={(e) => setNewWhisperMessage(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSendWhisper()}
                />
                <IconButton onClick={handleSendWhisper} color="primary">
                  <Send />
                </IconButton>
              </Box>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setWhisperDialogOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Alert Details Dialog */}
      <Dialog
        open={alertDialogOpen}
        onClose={() => setAlertDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          Alert Details - {selectedAlert?.alertType}
        </DialogTitle>
        <DialogContent>
          {selectedAlert && (
            <Stack spacing={2}>
              <Alert severity={getSeverityColor(selectedAlert.severity) as any}>
                {selectedAlert.description}
              </Alert>
              <Box>
                <Typography variant="body2" color="text.secondary">
                  <strong>Agent:</strong> {selectedAlert.agentName}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  <strong>Time:</strong> {new Date(selectedAlert.timestamp).toLocaleString()}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  <strong>Call ID:</strong> {selectedAlert.callId}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  <strong>Customer ID:</strong> {selectedAlert.customerId}
                </Typography>
              </Box>
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAlertDialogOpen(false)}>Close</Button>
          <Button variant="contained" color="primary">
            Take Action
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default SupervisorDashboard; 