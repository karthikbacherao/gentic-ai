// @ts-nocheck
"use client";

import * as React from 'react';
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Divider from '@mui/material/Divider';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import SendIcon from '@mui/icons-material/Send';
import InfoIcon from '@mui/icons-material/Info';
import UpdateIcon from '@mui/icons-material/Update';
import { RegulatoryUpdateCard, AIChatInterface } from '../components';

// --- Interfaces ---
export interface RegulatoryUpdate {
  id: string;
  title: string;
  date: string;
  summary: string;
  impactAnalysis: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
}

// --- Mock Data ---
const mockUpdates: RegulatoryUpdate[] = [
  {
    id: '1',
    title: 'MCA amends rules for MGT-7A',
    date: 'July 25, 2025',
    summary: 'The Ministry of Corporate Affairs (MCA) has amended the rules for filing Form MGT-7A, introducing new disclosure requirements for small companies.',
    impactAnalysis: 'Your company will need to provide additional disclosures in the next annual return. Ensure your compliance team reviews the new requirements before the next filing deadline.'
  },
  {
    id: '2',
    title: 'CBDT extends ITR filing due date',
    date: 'July 20, 2025',
    summary: 'The Central Board of Direct Taxes (CBDT) has extended the due date for filing Income Tax Returns for companies to November 30, 2025.',
    impactAnalysis: 'You have additional time to prepare and file your company’s ITR. However, interest on outstanding tax liability will continue to accrue.'
  },
  {
    id: '3',
    title: 'SEBI mandates digital KYC for directors',
    date: 'July 10, 2025',
    summary: 'SEBI now requires all directors to complete KYC verification through a digital portal.',
    impactAnalysis: 'Directors must complete digital KYC before September 30th to avoid penalties. Coordinate with your directors to ensure timely compliance.'
  },
  {
    id: '4',
    title: 'GST Council revises late fee structure',
    date: 'June 30, 2025',
    summary: 'The GST Council has revised the late fee structure for delayed GST return filings, reducing penalties for small businesses.',
    impactAnalysis: 'If your company’s turnover is below the threshold, you may benefit from reduced late fees for any delayed GST filings.'
  },
];

const cannedAIResponses: { question: string; answer: string }[] = [
  {
    question: 'What is the due date for DIR-3 KYC?',
    answer: 'The annual due date for filing Form DIR-3 KYC for every director is September 30th.'
  },
  {
    question: 'When is the ITR filing deadline for companies?',
    answer: 'For companies, the ITR filing deadline is usually October 31st, but for AY 2025-26 it has been extended to November 30, 2025.'
  },
  {
    question: 'What are the new requirements for MGT-7A?',
    answer: 'The new MGT-7A rules require additional disclosures for small companies. Please review the latest MCA notification for details.'
  },
  {
    question: 'How do I complete digital KYC for directors?',
    answer: 'Directors can complete digital KYC through the SEBI portal using their registered email and mobile number.'
  },
];

// --- RegulatoryUpdateCard ---
function RegulatoryUpdateCardLocal({ update }: { update: RegulatoryUpdate }) {
  const theme = useTheme();
  return (
    <Card variant="outlined" sx={{ mb: 2 }}>
      <CardContent>
        <Stack spacing={1}>
          <Stack direction="row" alignItems="center" spacing={1}>
            <UpdateIcon color="primary" />
            <Typography variant="h6" fontWeight={600}>
              {update.title}
            </Typography>
            <Box sx={{ flex: 1 }} />
            <Typography variant="caption" color="text.secondary">
              {update.date}
            </Typography>
          </Stack>
          <Typography variant="body2" color="text.secondary">
            {update.summary}
          </Typography>
          <Divider sx={{ my: 1 }} />
          <Stack direction="row" alignItems="center" spacing={1}>
            <InfoIcon color="info" fontSize="small" />
            <Typography variant="subtitle2" color="info.main">
              AI Impact Analysis
            </Typography>
          </Stack>
          <Typography variant="body2" sx={{ color: theme.palette.info.dark }}>
            {update.impactAnalysis}
          </Typography>
        </Stack>
      </CardContent>
    </Card>
  );
}

// --- AIChatInterface ---
function AIChatInterfaceLocal() {
  const [messages, setMessages] = React.useState<ChatMessage[]>([
    {
      id: 'ai-1',
      sender: 'ai',
      text: 'Hello! I am your AI Compliance Assistant. How can I help you with regulatory compliance today?'
    }
  ]);
  const [input, setInput] = React.useState('');
  const [isThinking, setIsThinking] = React.useState(false);
  const chatBottomRef = React.useRef<HTMLDivElement>(null);

  // Scroll to bottom on new message
  React.useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = () => {
    if (!input.trim()) return;
    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: input.trim(),
    };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsThinking(true);

    // Simulate AI response after 1.2s
    setTimeout(() => {
      const canned = cannedAIResponses.find((c) =>
        userMessage.text.toLowerCase().includes(c.question.toLowerCase())
      );
      const aiText = canned
        ? canned.answer
        : 'I am here to help! Please provide more details or ask another compliance question.';
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          sender: 'ai',
          text: aiText,
        },
      ]);
      setIsThinking(false);
    }, 1200);
  };

  return (
    <Paper elevation={2} sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
        <Typography variant="h6" fontWeight={600}>
          AI Compliance Assistant
        </Typography>
      </Box>
      <Box sx={{ flex: 1, overflowY: 'auto', p: 2, bgcolor: 'background.default' }}>
        {messages.map((msg) => (
          <Box
            key={msg.id}
            sx={{
              display: 'flex',
              justifyContent: msg.sender === 'user' ? 'flex-end' : 'flex-start',
              mb: 1.5,
            }}
          >
            <Box
              sx={{
                maxWidth: '75%',
                px: 2,
                py: 1,
                borderRadius: 2,
                bgcolor:
                  msg.sender === 'user'
                    ? 'primary.main'
                    : 'grey.200',
                color:
                  msg.sender === 'user'
                    ? 'primary.contrastText'
                    : 'text.primary',
                boxShadow: 1,
              }}
            >
              <Typography variant="body2">{msg.text}</Typography>
            </Box>
          </Box>
        ))}
        {isThinking && (
          <Box sx={{ display: 'flex', justifyContent: 'flex-start', mb: 1.5 }}>
            <Box
              sx={{
                maxWidth: '75%',
                px: 2,
                py: 1,
                borderRadius: 2,
                bgcolor: 'grey.200',
                color: 'text.secondary',
                fontStyle: 'italic',
                boxShadow: 1,
              }}
            >
              <Typography variant="body2">AI is typing…</Typography>
            </Box>
          </Box>
        )}
        <div ref={chatBottomRef} />
      </Box>
      <Divider />
      <Box sx={{ p: 2, display: 'flex', gap: 1 }}>
        <TextField
          fullWidth
          size="small"
          placeholder="Type your compliance question…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleSend();
          }}
          disabled={isThinking}
        />
        <IconButton color="primary" onClick={handleSend} disabled={isThinking || !input.trim()}>
          <SendIcon />
        </IconButton>
      </Box>
    </Paper>
  );
}

// --- SupportPage ---
export default function SupportPage() {
  const theme = useTheme();
  return (
    <Box sx={{ width: '100%', p: { xs: 1, md: 3 }, height: '100%', minHeight: '80vh' }}>
      <Grid container spacing={3}>
        {/* AI Compliance Assistant */}
        <Grid xs={12} sm={6}>
          <AIChatInterfaceLocal />
        </Grid>
        {/* Regulatory News Feed */}
        <Grid xs={12} sm={6}>
          <Paper elevation={2} sx={{ height: { xs: 'auto', md: '80vh' }, display: 'flex', flexDirection: 'column' }}>
            <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
              <Typography variant="h6" fontWeight={600}>
                Latest Regulatory Updates
              </Typography>
            </Box>
            <Box sx={{ flex: 1, overflowY: 'auto', p: 2 }}>
              {mockUpdates.map((update) => (
                <RegulatoryUpdateCardLocal key={update.id} update={update} />
              ))}
            </Box>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
} 