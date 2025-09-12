// @ts-nocheck
"use client";

import * as React from 'react';
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Avatar from '@mui/material/Avatar';
import Chip from '@mui/material/Chip';
import Paper from '@mui/material/Paper';
import { styled } from '@mui/material/styles';
import SendIcon from '@mui/icons-material/Send';
import SmartToyIcon from '@mui/icons-material/SmartToy';
import PersonIcon from '@mui/icons-material/Person';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import MicIcon from '@mui/icons-material/Mic';
import StopIcon from '@mui/icons-material/Stop';

export interface ChatMessage {
  id: string;
  content: string;
  sender: 'user' | 'ai';
  timestamp: Date;
  type: 'text' | 'file' | 'system';
  attachments?: Array<{
    name: string;
    url: string;
    type: string;
  }>;
  status?: 'sending' | 'sent' | 'error';
}

export interface AIChatInterfaceProps {
  messages: ChatMessage[];
  onSendMessage?: (message: string) => void;
  onFileUpload?: (files: File[]) => void;
  onVoiceInput?: () => void;
  onStopVoice?: () => void;
  isTyping?: boolean;
  isRecording?: boolean;
  placeholder?: string;
  variant?: 'compact' | 'detailed';
  sx?: any;
}

const StyledCard = styled(Card)(({ theme }) => ({
  height: '100%',
  display: 'flex',
  flexDirection: 'column',
  ...(theme.sizing === 'compact' && {
    '& .MuiCardContent-root': {
      padding: theme.spacing(1.5),
    },
  }),
}));

const MessageBubble = styled(Box, {
  shouldForwardProp: (prop) => !['isUser', 'isTyping'].includes(prop as string),
})<{ isUser: boolean; isTyping: boolean }>(({ theme, isUser, isTyping }) => ({
  maxWidth: '70%',
  padding: theme.spacing(1.5),
  borderRadius: theme.shape.borderRadius,
  marginBottom: theme.spacing(1),
  wordWrap: 'break-word',
  
  ...(isUser && {
    backgroundColor: theme.palette.primary.main,
    color: theme.palette.primary.contrastText,
    marginLeft: 'auto',
    borderBottomRightRadius: 4,
  }),
  
  ...(!isUser && {
    backgroundColor: theme.palette.grey[100],
    color: theme.palette.text.primary,
    marginRight: 'auto',
    borderBottomLeftRadius: 4,
  }),
  
  ...(isTyping && {
    backgroundColor: theme.palette.grey[200],
    color: theme.palette.text.secondary,
    fontStyle: 'italic',
  }),
  
  ...(theme.sizing === 'compact' && {
    padding: theme.spacing(1),
    fontSize: '0.875rem',
  }),
}));

const TypingIndicator = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(0.5),
  padding: theme.spacing(1),
  color: theme.palette.text.secondary,
  fontSize: theme.sizing === 'compact' ? '0.75rem' : '0.875rem',
}));

export default function AIChatInterface({
  messages,
  onSendMessage,
  onFileUpload,
  onVoiceInput,
  onStopVoice,
  isTyping = false,
  isRecording = false,
  placeholder = "Ask about regulatory compliance...",
  variant = 'detailed',
  sx,
}: AIChatInterfaceProps) {
  const theme = useTheme();
  const [inputValue, setInputValue] = React.useState('');
  const [fileInputRef] = React.useState(React.useRef<HTMLInputElement>(null));
  const messagesEndRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = () => {
    if (inputValue.trim() && onSendMessage) {
      onSendMessage(inputValue.trim());
      setInputValue('');
    }
  };

  const handleKeyPress = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSendMessage();
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    if (files.length > 0 && onFileUpload) {
      onFileUpload(files);
    }
    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleVoiceToggle = () => {
    if (isRecording) {
      onStopVoice?.();
    } else {
      onVoiceInput?.();
    }
  };

  const formatTimestamp = (date: Date) => {
    return date.toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const renderMessage = (message: ChatMessage) => {
    const isUser = message.sender === 'user';
    
    return (
      <Box key={message.id} sx={{ mb: 2 }}>
        <Stack direction="row" spacing={1} alignItems="flex-start">
          <Avatar
            sx={{
              width: theme.sizing === 'compact' ? 28 : 32,
              height: theme.sizing === 'compact' ? 28 : 32,
              backgroundColor: isUser ? theme.palette.primary.main : '#7b1fa2',
            }}
          >
            {isUser ? <PersonIcon /> : <SmartToyIcon />}
          </Avatar>
          
          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 0.5 }}>
              <Typography
                variant="caption"
                sx={{
                  fontWeight: 600,
                  fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
                  color: isUser ? 'primary.main' : '#7b1fa2',
                }}
              >
                {isUser ? 'You' : 'AI Assistant'}
              </Typography>
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{
                  fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
                }}
              >
                {formatTimestamp(message.timestamp)}
              </Typography>
              {message.status === 'sending' && (
                <Chip
                  label="Sending..."
                  size="small"
                  sx={{
                    fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
                    height: 16,
                  }}
                />
              )}
            </Stack>
            
            <MessageBubble isUser={isUser} isTyping={false}>
              <Typography
                variant="body2"
                sx={{
                  fontSize: theme.sizing === 'compact' ? '0.875rem' : '1rem',
                  lineHeight: 1.4,
                }}
              >
                {message.content}
              </Typography>
              
              {message.attachments && message.attachments.length > 0 && (
                <Stack spacing={1} sx={{ mt: 1 }}>
                  {message.attachments.map((attachment, index) => (
                    <Chip
                      key={index}
                      label={attachment.name}
                      size="small"
                      variant="outlined"
                      onClick={() => window.open(attachment.url, '_blank')}
                      sx={{
                        fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
                        cursor: 'pointer',
                      }}
                    />
                  ))}
                </Stack>
              )}
            </MessageBubble>
          </Box>
        </Stack>
      </Box>
    );
  };

  return (
    <StyledCard sx={sx}>
      <CardContent sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
        {/* Header */}
        <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
          <SmartToyIcon sx={{ color: '#7b1fa2' }} />
          <Typography
            variant="h6"
            sx={{
              fontSize: theme.sizing === 'dense' ? '1rem' : theme.sizing === 'compact' ? '0.875rem' : '1.125rem',
              fontWeight: 600,
            }}
          >
            AI Compliance Assistant
          </Typography>
          <Chip
            label="Live"
            size="small"
            sx={{
              backgroundColor: '#4caf50',
              color: 'white',
              fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
            }}
          />
        </Stack>

        {/* Messages Area */}
        <Box
          sx={{
            flexGrow: 1,
            overflowY: 'auto',
            mb: 2,
            maxHeight: 400,
            minHeight: 200,
            border: 1,
            borderColor: 'divider',
            borderRadius: 1,
            p: 2,
            backgroundColor: theme.palette.background.default,
          }}
        >
          {messages.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 4 }}>
              <SmartToyIcon sx={{ fontSize: 48, color: 'text.secondary', mb: 1 }} />
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{
                  fontSize: theme.sizing === 'compact' ? '0.75rem' : '0.875rem',
                }}
              >
                Ask me anything about regulatory compliance, filing deadlines, or company law requirements.
              </Typography>
            </Box>
          ) : (
            <>
              {messages.map(renderMessage)}
              {isTyping && (
                <Stack direction="row" spacing={1} alignItems="flex-start">
                  <Avatar
                    sx={{
                      width: theme.sizing === 'compact' ? 28 : 32,
                      height: theme.sizing === 'compact' ? 28 : 32,
                      backgroundColor: '#7b1fa2',
                    }}
                  >
                    <SmartToyIcon />
                  </Avatar>
                  <MessageBubble isUser={false} isTyping={true}>
                    <TypingIndicator>
                      <Box
                        sx={{
                          display: 'flex',
                          gap: 0.5,
                          alignItems: 'center',
                        }}
                      >
                        <Box
                          sx={{
                            width: 4,
                            height: 4,
                            borderRadius: '50%',
                            backgroundColor: 'currentColor',
                            animation: 'pulse 1.4s ease-in-out infinite both',
                            '&:nth-of-type(1)': { animationDelay: '0s' },
                            '&:nth-of-type(2)': { animationDelay: '0.2s' },
                            '&:nth-of-type(3)': { animationDelay: '0.4s' },
                            '@keyframes pulse': {
                              '0%, 80%, 100%': {
                                opacity: 0.3,
                                transform: 'scale(0.8)',
                              },
                              '40%': {
                                opacity: 1,
                                transform: 'scale(1)',
                              },
                            },
                          }}
                        />
                        <Box
                          sx={{
                            width: 4,
                            height: 4,
                            borderRadius: '50%',
                            backgroundColor: 'currentColor',
                            animation: 'pulse 1.4s ease-in-out infinite both',
                          }}
                        />
                        <Box
                          sx={{
                            width: 4,
                            height: 4,
                            borderRadius: '50%',
                            backgroundColor: 'currentColor',
                            animation: 'pulse 1.4s ease-in-out infinite both',
                          }}
                        />
                      </Box>
                      AI is typing...
                    </TypingIndicator>
                  </MessageBubble>
                </Stack>
              )}
            </>
          )}
          <div ref={messagesEndRef} />
        </Box>

        {/* Input Area */}
        <Paper variant="outlined" sx={{ p: 1 }}>
          <Stack direction="row" spacing={1} alignItems="flex-end">
            <TextField
              multiline
              maxRows={4}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder={placeholder}
              variant="standard"
              fullWidth
              disabled={isRecording}
              sx={{
                '& .MuiInputBase-root': {
                  fontSize: theme.sizing === 'compact' ? '0.875rem' : '1rem',
                },
              }}
            />
            
            <Stack direction="row" spacing={0.5}>
              {onFileUpload && (
                <IconButton
                  size="small"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isRecording}
                  sx={{
                    padding: theme.sizing === 'compact' ? theme.spacing(0.5) : theme.spacing(0.75),
                  }}
                >
                  <AttachFileIcon fontSize="small" />
                </IconButton>
              )}
              
              {onVoiceInput && (
                <IconButton
                  size="small"
                  onClick={handleVoiceToggle}
                  color={isRecording ? 'error' : 'default'}
                  sx={{
                    padding: theme.sizing === 'compact' ? theme.spacing(0.5) : theme.spacing(0.75),
                  }}
                >
                  {isRecording ? <StopIcon fontSize="small" /> : <MicIcon fontSize="small" />}
                </IconButton>
              )}
              
              <IconButton
                size="small"
                onClick={handleSendMessage}
                disabled={!inputValue.trim() || isRecording}
                sx={{
                  backgroundColor: theme.palette.primary.main,
                  color: 'white',
                  padding: theme.sizing === 'compact' ? theme.spacing(0.5) : theme.spacing(0.75),
                  '&:hover': {
                    backgroundColor: theme.palette.primary.dark,
                  },
                  '&:disabled': {
                    backgroundColor: theme.palette.action.disabled,
                  },
                }}
              >
                <SendIcon fontSize="small" />
              </IconButton>
            </Stack>
          </Stack>
        </Paper>

        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          multiple
          onChange={handleFileUpload}
          style={{ display: 'none' }}
        />
      </CardContent>
    </StyledCard>
  );
} 