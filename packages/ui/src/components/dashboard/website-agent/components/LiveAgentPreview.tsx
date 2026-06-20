// @ts-nocheck
"use client";

import * as React from 'react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Avatar from '@mui/material/Avatar';
import { alpha } from '@mui/material/styles';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import SendIcon from '@mui/icons-material/Send';
import SupportAgentIcon from '@mui/icons-material/SupportAgent';
import PersonIcon from '@mui/icons-material/Person';
import SettingsIcon from '@mui/icons-material/Settings';
import PreviewIcon from '@mui/icons-material/Preview';
import FullscreenIcon from '@mui/icons-material/Fullscreen';
import FullscreenExitIcon from '@mui/icons-material/FullscreenExit';

export interface Message {
  id: string;
  text: string;
  sender: 'user' | 'agent';
  timestamp: Date;
  type?: 'text' | 'image' | 'file';
}

export interface LiveAgentPreviewProps {
  agentId?: string;
  agentName?: string;
  agentDescription?: string;
  agentAvatar?: string;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  onSettings?: () => void;
}

const demoMessages: Message[] = [
  {
    id: '1',
    text: 'Hello! I\'m your AI assistant. How can I help you today?',
    sender: 'agent',
    timestamp: new Date(Date.now() - 300000),
  },
  {
    id: '2',
    text: 'Hi! I have a question about your pricing plans.',
    sender: 'user',
    timestamp: new Date(Date.now() - 240000),
  },
  {
    id: '3',
    text: 'Great! I\'d be happy to help you with pricing information. We offer several plans to meet different needs. What type of business are you looking to support?',
    sender: 'agent',
    timestamp: new Date(Date.now() - 180000),
  },
  {
    id: '4',
    text: 'I run a small e-commerce store with about 1000 customers.',
    sender: 'user',
    timestamp: new Date(Date.now() - 120000),
  },
  {
    id: '5',
    text: 'Perfect! For a small e-commerce store with 1000 customers, I\'d recommend our "Professional" plan at $49/month. This includes unlimited conversations, advanced analytics, and CRM integration. Would you like me to show you the full feature comparison?',
    sender: 'agent',
    timestamp: new Date(Date.now() - 60000),
  },
];

const previewHeaderIconButtonSx = {
  color: 'primary.contrastText',
  bgcolor: 'transparent',
  border: 'none',
  boxShadow: 'none',
  backgroundImage: 'none',
  '&:hover': {
    bgcolor: (theme) => alpha(theme.palette.primary.contrastText, 0.12),
    border: 'none',
    boxShadow: 'none',
    backgroundImage: 'none',
  },
} as const;

export default function LiveAgentPreview({
  agentId = 'demo-agent',
  agentName = 'Customer Support Bot',
  agentDescription = 'Your friendly AI assistant for customer support',
  agentAvatar,
  isFullscreen = false,
  onToggleFullscreen,
  onSettings,
}: LiveAgentPreviewProps) {
  const [messages, setMessages] = React.useState<Message[]>(demoMessages);
  const [inputValue, setInputValue] = React.useState('');
  const [isTyping, setIsTyping] = React.useState(false);
  const messagesEndRef = React.useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    if (messagesEndRef.current && !isFullscreen) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  };

  React.useEffect(() => {
    // Only scroll if not in fullscreen mode to prevent page scrolling
    if (!isFullscreen) {
      scrollToBottom();
    }
  }, [messages, isFullscreen]);

  // Prevent body scrolling when in fullscreen mode
  React.useEffect(() => {
    if (isFullscreen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    // Cleanup on unmount
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isFullscreen]);

  const handleSendMessage = async () => {
    if (!inputValue.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: inputValue,
      sender: 'user',
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsTyping(true);

    // Simulate agent response
    setTimeout(() => {
      const agentMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: getAgentResponse(inputValue),
        sender: 'agent',
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, agentMessage]);
      setIsTyping(false);
    }, 1500);
  };

  const getAgentResponse = (userInput: string): string => {
    const responses = [
      "I understand your question. Let me help you with that.",
      "That's a great question! Here's what I can tell you...",
      "I'd be happy to assist you with that. Let me provide some information...",
      "Thanks for asking! Here's what you need to know...",
      "I can help you with that. Let me explain...",
    ];
    return responses[Math.floor(Math.random() * responses.length)];
  };

  const handleKeyPress = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSendMessage();
    }
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <Card
      sx={{
        height: isFullscreen ? 'calc(100vh - 64px)' : '600px',
        display: 'flex',
        flexDirection: 'column',
        maxWidth: isFullscreen ? '100%' : '400px',
        width: '100%',
        boxShadow: (theme) => theme.shadows[8],
        ...(isFullscreen && {
          position: 'fixed',
          top: '64px',
          left: '240px', // Account for sidebar width
          right: 0,
          bottom: 0,
          zIndex: 1000,
          width: 'calc(100vw - 240px)', // Adjust width to account for sidebar
        }),
      }}
    >
      {/* Header */}
      <Box
        sx={{
          p: 2,
          borderBottom: '1px solid',
          borderColor: 'divider',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          bgcolor: 'primary.main',
          color: 'primary.contrastText',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Avatar
            src={agentAvatar}
            sx={{ 
              width: 40, 
              height: 40, 
              bgcolor: 'primary.contrastText',
              color: 'primary.main'
            }}
          >
            {!agentAvatar && <SupportAgentIcon />}
          </Avatar>
          <Box>
            <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
              {agentName}
            </Typography>
            <Typography variant="caption" sx={{ opacity: 0.8 }}>
              {agentDescription}
            </Typography>
          </Box>
        </Box>
        <Box sx={{ display: 'flex', gap: 0.5 }}>
          <IconButton
            size="small"
            aria-label="Agent settings"
            onClick={onSettings}
            sx={previewHeaderIconButtonSx}
          >
            <SettingsIcon fontSize="small" />
          </IconButton>
          <IconButton
            size="small"
            aria-label={isFullscreen ? 'Exit fullscreen preview' : 'Fullscreen preview'}
            onClick={onToggleFullscreen}
            sx={previewHeaderIconButtonSx}
          >
            {isFullscreen ? <FullscreenExitIcon fontSize="small" /> : <FullscreenIcon fontSize="small" />}
          </IconButton>
        </Box>
      </Box>

      {/* Messages */}
      <Box
        sx={{
          flex: 1,
          overflow: 'auto',
          p: 2,
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
        }}
      >
        {messages.map((message) => (
          <Box
            key={message.id}
            sx={{
              display: 'flex',
              justifyContent: message.sender === 'user' ? 'flex-end' : 'flex-start',
              gap: 1,
            }}
          >
            {message.sender === 'agent' && (
              <Avatar
                src={agentAvatar}
                sx={{ 
                  width: 32, 
                  height: 32, 
                  bgcolor: 'primary.main',
                  color: 'primary.contrastText'
                }}
              >
                {!agentAvatar && <SupportAgentIcon fontSize="small" />}
              </Avatar>
            )}
            <Box
              sx={{
                maxWidth: '70%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: message.sender === 'user' ? 'flex-end' : 'flex-start',
              }}
            >
              <Card
                sx={{
                  bgcolor: message.sender === 'user' ? 'primary.main' : 'grey.100',
                  color: message.sender === 'user' ? 'primary.contrastText' : 'text.primary',
                  borderRadius: 2,
                  px: 2,
                  py: 1,
                }}
              >
                <Typography variant="body2">{message.text}</Typography>
              </Card>
              <Typography
                variant="caption"
                sx={{ 
                  color: 'text.secondary', 
                  mt: 0.5,
                  fontSize: '0.7rem'
                }}
              >
                {formatTime(message.timestamp)}
              </Typography>
            </Box>
            {message.sender === 'user' && (
              <Avatar
                sx={{ 
                  width: 32, 
                  height: 32, 
                  bgcolor: 'grey.300',
                  color: 'text.secondary'
                }}
              >
                <PersonIcon fontSize="small" />
              </Avatar>
            )}
          </Box>
        ))}
        
        {isTyping && (
          <Box sx={{ display: 'flex', justifyContent: 'flex-start', gap: 1 }}>
            <Avatar
              src={agentAvatar}
              sx={{ 
                width: 32, 
                height: 32, 
                bgcolor: 'primary.main',
                color: 'primary.contrastText'
              }}
            >
              {!agentAvatar && <SupportAgentIcon fontSize="small" />}
            </Avatar>
            <Card
              sx={{
                bgcolor: 'grey.100',
                borderRadius: 2,
                px: 2,
                py: 1,
              }}
            >
              <Typography variant="body2" sx={{ fontStyle: 'italic' }}>
                Typing...
              </Typography>
            </Card>
          </Box>
        )}
        
        <div ref={messagesEndRef} />
      </Box>

      <Divider />

      {/* Input */}
      <Box sx={{ p: 2 }}>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <TextField
            fullWidth
            size="small"
            placeholder="Type your message..."
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={handleKeyPress}
            disabled={isTyping}
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: 3,
              },
            }}
          />
          <Button
            variant="contained"
            onClick={handleSendMessage}
            disabled={!inputValue.trim() || isTyping}
            sx={{ borderRadius: 3, minWidth: 'auto', px: 2 }}
          >
            <SendIcon />
          </Button>
        </Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 1 }}>
          <Typography variant="caption" color="text.secondary">
            Agent ID: {agentId}
          </Typography>
          <Chip
            label="Live Preview"
            size="small"
            color="success"
            variant="outlined"
            icon={<PreviewIcon />}
          />
        </Box>
      </Box>
    </Card>
  );
} 