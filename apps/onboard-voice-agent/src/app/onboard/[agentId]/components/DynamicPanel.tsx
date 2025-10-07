'use client';

import React from 'react';
import {
  Box,
  Typography,
  Button,
  TextField,
  Paper,
  Stack,
  Avatar,
  Chip,
  Link,
} from '@mui/material';
import {
  Email,
  Phone,
  Person,
  Business,
  CheckCircle,
  Info,
} from '@mui/icons-material';

interface PanelState {
  type: string;
  title: string;
  subtitle?: string;
  visual?: string;
  options?: Array<{ label: string; value: string }>;
  placeholder?: string;
  helpText?: string;
  required?: boolean;
  value?: string;
  snippet?: string;
  linkUrl?: string;
}

interface DynamicPanelProps {
  panelState: PanelState;
  brandColors: {
    primary: string;
    secondary: string;
    accent: string;
  };
  onOptionSelect: (value: string) => void;
}

export function DynamicPanel({ panelState, brandColors, onOptionSelect }: DynamicPanelProps) {
  const getVisualIcon = (visualType: string) => {
    switch (visualType) {
      case 'email-icon':
        return <Email sx={{ fontSize: '3rem', color: brandColors.primary }} />;
      case 'phone-icon':
        return <Phone sx={{ fontSize: '3rem', color: brandColors.primary }} />;
      case 'person-icon':
        return <Person sx={{ fontSize: '3rem', color: brandColors.primary }} />;
      case 'business-icon':
        return <Business sx={{ fontSize: '3rem', color: brandColors.primary }} />;
      case 'goal-icon':
        return <CheckCircle sx={{ fontSize: '3rem', color: brandColors.primary }} />;
      case 'team-icon':
        return <Person sx={{ fontSize: '3rem', color: brandColors.primary }} />;
      default:
        return <Info sx={{ fontSize: '3rem', color: brandColors.primary }} />;
    }
  };

  const renderPanelContent = () => {
    switch (panelState.type) {
      case 'options':
        return (
          <Stack spacing={3} alignItems="center">
            {/* Visual Icon */}
            {panelState.visual && (
              <Box sx={{ mb: 2 }}>
                {getVisualIcon(panelState.visual)}
              </Box>
            )}
            
            {/* Title */}
            <Typography
              variant="h4"
              sx={{
                fontWeight: 600,
                color: brandColors.primary,
                textAlign: 'center',
                lineHeight: 1.2,
              }}
            >
              {panelState.title}
            </Typography>
            
            {/* Subtitle */}
            {panelState.subtitle && (
              <Typography
                variant="h6"
                sx={{
                  color: '#6b7280',
                  textAlign: 'center',
                  fontWeight: 400,
                }}
              >
                {panelState.subtitle}
              </Typography>
            )}
            
            {/* Options */}
            {panelState.options && (
              <Stack spacing={2} sx={{ width: '100%', maxWidth: 400 }}>
                {panelState.options.map((option, index) => (
                  <Button
                    key={index}
                    variant="outlined"
                    size="large"
                    onClick={() => onOptionSelect(option.value)}
                    sx={{
                      py: 2,
                      px: 3,
                      borderRadius: 3,
                      borderColor: brandColors.primary + '40',
                      color: brandColors.primary,
                      fontWeight: 500,
                      fontSize: '1.1rem',
                      textTransform: 'none',
                      '&:hover': {
                        backgroundColor: brandColors.primary + '10',
                        borderColor: brandColors.primary,
                        transform: 'translateY(-2px)',
                        boxShadow: `0 4px 12px ${brandColors.primary}30`,
                      },
                      transition: 'all 0.2s ease-in-out',
                    }}
                  >
                    {option.label}
                  </Button>
                ))}
              </Stack>
            )}
          </Stack>
        );

      case 'text_input':
      case 'email':
      case 'phone':
        return (
          <Stack spacing={3} alignItems="center">
            {/* Visual Icon */}
            {panelState.visual && (
              <Box sx={{ mb: 2 }}>
                {getVisualIcon(panelState.visual)}
              </Box>
            )}
            
            {/* Title */}
            <Typography
              variant="h4"
              sx={{
                fontWeight: 600,
                color: brandColors.primary,
                textAlign: 'center',
                lineHeight: 1.2,
              }}
            >
              {panelState.title}
            </Typography>
            
            {/* Subtitle */}
            {panelState.subtitle && (
              <Typography
                variant="h6"
                sx={{
                  color: '#6b7280',
                  textAlign: 'center',
                  fontWeight: 400,
                }}
              >
                {panelState.subtitle}
              </Typography>
            )}
            
            {/* Input Field */}
            <Box sx={{ width: '100%', maxWidth: 400 }}>
              <TextField
                fullWidth
                variant="outlined"
                placeholder={panelState.placeholder}
                type={panelState.type === 'email' ? 'email' : panelState.type === 'phone' ? 'tel' : 'text'}
                required={panelState.required}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 3,
                    fontSize: '1.1rem',
                    '& fieldset': {
                      borderColor: brandColors.primary + '40',
                    },
                    '&:hover fieldset': {
                      borderColor: brandColors.primary + '60',
                    },
                    '&.Mui-focused fieldset': {
                      borderColor: brandColors.primary,
                    },
                  },
                }}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    const target = e.target as HTMLInputElement;
                    onOptionSelect(target.value);
                  }
                }}
              />
              
              {/* Help Text */}
              {panelState.helpText && (
                <Typography
                  variant="body2"
                  sx={{
                    color: '#6b7280',
                    textAlign: 'center',
                    mt: 2,
                  }}
                >
                  {panelState.helpText}
                </Typography>
              )}
            </Box>
          </Stack>
        );

      case 'confirmation':
        return (
          <Stack spacing={3} alignItems="center">
            {/* Success Icon */}
            <Box sx={{ mb: 2 }}>
              <CheckCircle sx={{ fontSize: '4rem', color: brandColors.accent }} />
            </Box>
            
            {/* Title */}
            <Typography
              variant="h4"
              sx={{
                fontWeight: 600,
                color: brandColors.primary,
                textAlign: 'center',
                lineHeight: 1.2,
              }}
            >
              {panelState.title}
            </Typography>
            
            {/* Confirmed Value */}
            {panelState.value && (
              <Chip
                label={panelState.value}
                sx={{
                  backgroundColor: brandColors.primary + '20',
                  color: brandColors.primary,
                  fontWeight: 600,
                  fontSize: '1.1rem',
                  py: 2,
                  px: 3,
                }}
              />
            )}
            
            {/* Next Action */}
            <Typography
              variant="body1"
              sx={{
                color: '#6b7280',
                textAlign: 'center',
                fontStyle: 'italic',
              }}
            >
              Moving to the next question...
            </Typography>
          </Stack>
        );

      case 'rag_snippet':
        return (
          <Stack spacing={3} alignItems="center">
            {/* Title */}
            <Typography
              variant="h4"
              sx={{
                fontWeight: 600,
                color: brandColors.primary,
                textAlign: 'center',
                lineHeight: 1.2,
              }}
            >
              {panelState.title}
            </Typography>
            
            {/* Snippet */}
            {panelState.snippet && (
              <Paper
                elevation={1}
                sx={{
                  p: 3,
                  backgroundColor: '#f8fafc',
                  borderRadius: 3,
                  border: `1px solid ${brandColors.primary}20`,
                  maxWidth: 500,
                }}
              >
                <Typography
                  variant="body1"
                  sx={{
                    color: '#374151',
                    lineHeight: 1.6,
                    textAlign: 'center',
                  }}
                >
                  {panelState.snippet}
                </Typography>
              </Paper>
            )}
            
            {/* Link */}
            {panelState.linkUrl && (
              <Link
                href={panelState.linkUrl}
                target="_blank"
                rel="noopener noreferrer"
                sx={{
                  color: brandColors.primary,
                  fontWeight: 500,
                  textDecoration: 'none',
                  '&:hover': {
                    textDecoration: 'underline',
                  },
                }}
              >
                Read Full Policy
              </Link>
            )}
          </Stack>
        );

      default:
        return (
          <Stack spacing={3} alignItems="center">
            <Typography
              variant="h4"
              sx={{
                fontWeight: 600,
                color: brandColors.primary,
                textAlign: 'center',
              }}
            >
              {panelState.title}
            </Typography>
            {panelState.subtitle && (
              <Typography
                variant="h6"
                sx={{
                  color: '#6b7280',
                  textAlign: 'center',
                }}
              >
                {panelState.subtitle}
              </Typography>
            )}
          </Stack>
        );
    }
  };

  return (
    <Paper
      elevation={2}
      sx={{
        height: '100%',
        p: 4,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        backgroundColor: 'white',
        borderRadius: 3,
        border: `2px solid ${brandColors.primary}20`,
        // Subtle background color based on panel state
        background: panelState.type === 'confirmation' 
          ? `linear-gradient(135deg, ${brandColors.accent}10 0%, ${brandColors.primary}10 100%)`
          : panelState.type === 'rag_snippet'
          ? `linear-gradient(135deg, ${brandColors.secondary}10 0%, ${brandColors.primary}10 100%)`
          : 'white',
      }}
    >
      {renderPanelContent()}
    </Paper>
  );
}
