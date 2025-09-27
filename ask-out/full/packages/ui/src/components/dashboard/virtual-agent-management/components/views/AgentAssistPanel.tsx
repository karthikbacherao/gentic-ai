// @ts-nocheck
'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Box,
  Paper,
  Typography,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  TextField,
  Button,
  Checkbox,
  FormControlLabel,
  Divider,
  IconButton,
  Tooltip,
  Snackbar,
  Alert,
} from '@mui/material';
import {
  ExpandMore as ExpandMoreIcon,
  ContentCopy as CopyIcon,
  Save as SaveIcon,
  Refresh as RefreshIcon,
  VolumeUp as VolumeUpIcon,
  VolumeOff as VolumeOffIcon,
} from '@mui/icons-material';

import StatusBadge from '../common/StatusBadge';
import KnowledgeCard from '../common/KnowledgeCard';
import {
  TranscriptMessage,
  KnowledgeCard as KnowledgeCardType,
  ComplianceItem,
  CallSummary,
  fetchLiveTranscript,
  fetchKnowledgeCards,
  fetchComplianceChecklist,
  fetchCallSummary,
  simulateNewMessage,
  getCurrentSentiment,
} from '../../pages/demo-data/agentAssistData';

interface AgentAssistPanelProps {
  width?: number;
  spacing?: 'compact' | 'dense' | 'standard';
}

const AgentAssistPanel: React.FC<AgentAssistPanelProps> = ({
  width = 400,
  spacing = 'standard',
}) => {
  const [transcript, setTranscript] = useState<TranscriptMessage[]>([]);
  const [knowledgeCards, setKnowledgeCards] = useState<KnowledgeCardType[]>([]);
  const [complianceChecklist, setComplianceChecklist] = useState<ComplianceItem[]>([]);
  const [callSummary, setCallSummary] = useState<CallSummary | null>(null);
  const [summaryText, setSummaryText] = useState('');
  const [currentSentiment, setCurrentSentiment] = useState('Neutral');
  const [isMuted, setIsMuted] = useState(false);
  const [showSnackbar, setShowSnackbar] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  
  const transcriptEndRef = useRef<HTMLDivElement>(null);
  const newMessageIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const getSpacingValue = () => {
    switch (spacing) {
      case 'compact':
        return { padding: 1, fontSize: '0.75rem', titleSize: '0.875rem' };
      case 'dense':
        return { padding: 1.5, fontSize: '0.875rem', titleSize: '1rem' };
      case 'standard':
      default:
        return { padding: 2, fontSize: '1rem', titleSize: '1.125rem' };
    }
  };

  const spacingConfig = getSpacingValue();

  useEffect(() => {
    const loadInitialData = async () => {
      try {
        const [transcriptData, cardsData, checklistData, summaryData] = await Promise.all([
          fetchLiveTranscript(),
          fetchKnowledgeCards(),
          fetchComplianceChecklist(),
          fetchCallSummary(),
        ]);
        
        setTranscript(transcriptData);
        setKnowledgeCards(cardsData);
        setComplianceChecklist(checklistData);
        setCallSummary(summaryData);
        setSummaryText(summaryData.summary);
        setCurrentSentiment(getCurrentSentiment(transcriptData));
      } catch (error) {
        console.error('Error loading agent assist data:', error);
      }
    };

    loadInitialData();

    // Simulate real-time new messages
    newMessageIntervalRef.current = setInterval(() => {
      const newMessage = simulateNewMessage();
      setTranscript(prev => {
        const updated = [...prev, newMessage];
        setCurrentSentiment(getCurrentSentiment(updated));
        return updated;
      });
    }, 8000); // New message every 8 seconds

    return () => {
      if (newMessageIntervalRef.current) {
        clearInterval(newMessageIntervalRef.current);
      }
    };
  }, []);

  useEffect(() => {
    // Auto-scroll to bottom when new messages arrive
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcript]);

  const handleComplianceToggle = (itemId: string) => {
    setComplianceChecklist(prev =>
      prev.map(item =>
        item.id === itemId ? { ...item, isCompleted: !item.isCompleted } : item
      )
    );
  };

  const handleCopySummary = () => {
    navigator.clipboard.writeText(summaryText);
    setSnackbarMessage('Summary copied to clipboard!');
    setShowSnackbar(true);
  };

  const handleSaveToCRM = () => {
    // Simulate saving to CRM
    setSnackbarMessage('Summary saved to CRM!');
    setShowSnackbar(true);
  };

  const handleRefreshSummary = async () => {
    try {
      const newSummary = await fetchCallSummary();
      setCallSummary(newSummary);
      setSummaryText(newSummary.summary);
      setSnackbarMessage('Summary refreshed!');
      setShowSnackbar(true);
    } catch (error) {
      console.error('Error refreshing summary:', error);
    }
  };

  const getSentimentStatus = (sentiment: string) => {
    switch (sentiment) {
      case 'Positive':
        return 'Active';
      case 'Negative':
        return 'Error';
      case 'Frustrated':
        return 'Needs Training';
      default:
        return 'Active';
    }
  };

  return (
    <Paper
      elevation={2}
      sx={{
        width,
        height: '100vh',
        display: 'flex',
        flexDirection: 'column',
        borderRadius: 0,
        borderLeft: '1px solid',
        borderColor: 'divider',
      }}
    >
      {/* Header */}
      <Box
        sx={{
          p: spacingConfig.padding,
          borderBottom: '1px solid',
          borderColor: 'divider',
          backgroundColor: 'background.paper',
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
          <Typography
            variant="h6"
            sx={{
              fontSize: spacingConfig.titleSize,
              fontWeight: 600,
            }}
          >
            Agent Assist
          </Typography>
          <Box sx={{ display: 'flex', gap: 0.5 }}>
            <Tooltip title={isMuted ? 'Unmute' : 'Mute'}>
              <IconButton size="small" onClick={() => setIsMuted(!isMuted)}>
                {isMuted ? <VolumeOffIcon /> : <VolumeUpIcon />}
              </IconButton>
            </Tooltip>
          </Box>
        </Box>
        
        {/* Sentiment Indicator */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Typography
            variant="caption"
            sx={{ fontSize: '0.8rem' }}
          >
            Customer Sentiment:
          </Typography>
          <StatusBadge status={getSentimentStatus(currentSentiment)} />
        </Box>
      </Box>

      {/* Content */}
      <Box sx={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        {/* Live Transcript */}
        <Box sx={{ p: spacingConfig.padding, borderBottom: '1px solid', borderColor: 'divider' }}>
          <Typography
            variant="subtitle2"
            sx={{
              fontSize: spacingConfig.fontSize,
              fontWeight: 600,
              mb: 1,
            }}
          >
            Live Transcript
          </Typography>
          <Box
            sx={{
              height: 200,
              overflowY: 'auto',
              border: '1px solid',
              borderColor: 'divider',
              borderRadius: 1,
              p: 1,
              backgroundColor: 'background.default',
            }}
          >
            {transcript.map((message) => (
              <Box
                key={message.id}
                sx={{
                  mb: 1,
                  p: 1,
                  borderRadius: 1,
                  backgroundColor: message.speaker === 'Agent' ? 'primary.50' : 'background.paper',
                  border: '1px solid',
                  borderColor: message.speaker === 'Agent' ? 'primary.200' : 'divider',
                }}
              >
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
                  <Typography
                    variant="caption"
                                         sx={{
                       fontSize: '0.8rem',
                       fontWeight: 600,
                       color: message.speaker === 'Agent' ? 'primary.main' : 'text.secondary',
                     }}
                  >
                    {message.speaker}
                  </Typography>
                  <Typography
                    variant="caption"
                                         sx={{
                       fontSize: '0.7rem',
                       color: 'text.disabled',
                     }}
                  >
                    {message.timestamp}
                  </Typography>
                </Box>
                <Typography
                  variant="body2"
                  sx={{
                    fontSize: spacingConfig.fontSize * 0.9,
                    lineHeight: 1.4,
                  }}
                >
                  {message.message}
                </Typography>
              </Box>
            ))}
            <div ref={transcriptEndRef} />
          </Box>
        </Box>

        {/* Accordion Sections */}
        <Box sx={{ flex: 1, overflow: 'auto' }}>
          <Accordion defaultExpanded>
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Typography
                variant="subtitle2"
                sx={{
                  fontSize: spacingConfig.fontSize,
                  fontWeight: 600,
                }}
              >
                Real-time Guidance
              </Typography>
            </AccordionSummary>
            <AccordionDetails sx={{ p: spacingConfig.padding }}>
              {/* Knowledge Cards */}
              <Box sx={{ mb: 2 }}>
                <Typography
                  variant="caption"
                  sx={{
                    fontSize: spacingConfig.fontSize * 0.8,
                    fontWeight: 600,
                    color: 'text.secondary',
                    mb: 1,
                    display: 'block',
                  }}
                >
                  Knowledge Cards
                </Typography>
                {knowledgeCards.map((card) => (
                  <KnowledgeCard
                    key={card.id}
                    title={card.title}
                    content={card.content}
                    priority={card.priority}
                    category={card.category}
                    triggerKeywords={card.triggerKeywords}
                    spacing={spacing}
                  />
                ))}
              </Box>

              <Divider sx={{ my: 1 }} />

              {/* Compliance Checklist */}
              <Box>
                <Typography
                  variant="caption"
                  sx={{
                    fontSize: spacingConfig.fontSize * 0.8,
                    fontWeight: 600,
                    color: 'text.secondary',
                    mb: 1,
                    display: 'block',
                  }}
                >
                  Compliance Checklist
                </Typography>
                {complianceChecklist.map((item) => (
                  <FormControlLabel
                    key={item.id}
                    control={
                      <Checkbox
                        checked={item.isCompleted}
                        onChange={() => handleComplianceToggle(item.id)}
                        size="small"
                        color={item.isRequired ? 'error' : 'primary'}
                      />
                    }
                    label={
                      <Typography
                        variant="body2"
                        sx={{
                          fontSize: spacingConfig.fontSize * 0.9,
                          textDecoration: item.isCompleted ? 'line-through' : 'none',
                          color: item.isCompleted ? 'text.disabled' : 'text.primary',
                        }}
                      >
                        {item.text}
                        {item.isRequired && (
                          <Typography
                            component="span"
                            sx={{
                              color: 'error.main',
                              fontSize: spacingConfig.fontSize * 0.8,
                              ml: 0.5,
                            }}
                          >
                            *
                          </Typography>
                        )}
                      </Typography>
                    }
                    sx={{ mb: 0.5, alignItems: 'flex-start' }}
                  />
                ))}
              </Box>
            </AccordionDetails>
          </Accordion>

          <Accordion>
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Typography
                variant="subtitle2"
                sx={{
                  fontSize: spacingConfig.fontSize,
                  fontWeight: 600,
                }}
              >
                Post-Call Summary
              </Typography>
            </AccordionSummary>
            <AccordionDetails sx={{ p: spacingConfig.padding }}>
              <Box sx={{ mb: 2 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                  <Typography
                    variant="caption"
                    sx={{
                      fontSize: spacingConfig.fontSize * 0.8,
                      fontWeight: 600,
                      color: 'text.secondary',
                    }}
                  >
                    Auto-Generated Summary
                  </Typography>
                  <Tooltip title="Refresh Summary">
                    <IconButton size="small" onClick={handleRefreshSummary}>
                      <RefreshIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </Box>
                <TextField
                  fullWidth
                  multiline
                  rows={6}
                  variant="outlined"
                  value={summaryText}
                  onChange={(e) => setSummaryText(e.target.value)}
                  sx={{
                    '& .MuiInputBase-root': {
                      fontSize: spacingConfig.fontSize * 0.9,
                    },
                  }}
                />
              </Box>
              
              <Box sx={{ display: 'flex', gap: 1 }}>
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<CopyIcon />}
                  onClick={handleCopySummary}
                  sx={{ fontSize: spacingConfig.fontSize * 0.8 }}
                >
                  Copy
                </Button>
                <Button
                  variant="contained"
                  size="small"
                  startIcon={<SaveIcon />}
                  onClick={handleSaveToCRM}
                  sx={{ fontSize: spacingConfig.fontSize * 0.8 }}
                >
                  Save to CRM
                </Button>
              </Box>
            </AccordionDetails>
          </Accordion>
        </Box>
      </Box>

      {/* Snackbar for notifications */}
      <Snackbar
        open={showSnackbar}
        autoHideDuration={3000}
        onClose={() => setShowSnackbar(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert onClose={() => setShowSnackbar(false)} severity="success" sx={{ width: '100%' }}>
          {snackbarMessage}
        </Alert>
      </Snackbar>
    </Paper>
  );
};

export default AgentAssistPanel; 