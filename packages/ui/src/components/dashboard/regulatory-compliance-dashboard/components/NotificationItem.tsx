// @ts-nocheck
"use client";

import * as React from 'react';
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Avatar from '@mui/material/Avatar';
import { styled } from '@mui/material/styles';
import NotificationsIcon from '@mui/icons-material/Notifications';
import WarningIcon from '@mui/icons-material/Warning';
import ErrorIcon from '@mui/icons-material/Error';
import InfoIcon from '@mui/icons-material/Info';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CloseIcon from '@mui/icons-material/Close';
import ScheduleIcon from '@mui/icons-material/Schedule';

export interface NotificationItemProps {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'error' | 'success' | 'deadline';
  priority: 'low' | 'medium' | 'high' | 'critical';
  timestamp: Date;
  read: boolean;
  actionable?: boolean;
  actionLabel?: string;
  onAction?: (id: string) => void;
  onDismiss?: (id: string) => void;
  onMarkAsRead?: (id: string) => void;
  variant?: 'card' | 'compact' | 'banner';
  sx?: any;
}

const notificationConfig = {
  info: {
    icon: InfoIcon,
    color: '#2196f3',
    backgroundColor: '#e3f2fd',
  },
  warning: {
    icon: WarningIcon,
    color: '#ff9800',
    backgroundColor: '#fff3e0',
  },
  error: {
    icon: ErrorIcon,
    color: '#f44336',
    backgroundColor: '#ffebee',
  },
  success: {
    icon: CheckCircleIcon,
    color: '#4caf50',
    backgroundColor: '#e8f5e8',
  },
  deadline: {
    icon: ScheduleIcon,
    color: '#9c27b0',
    backgroundColor: '#f3e5f5',
  },
};

const priorityConfig = {
  low: {
    color: '#4caf50',
    label: 'Low',
  },
  medium: {
    color: '#ff9800',
    label: 'Medium',
  },
  high: {
    color: '#f44336',
    label: 'High',
  },
  critical: {
    color: '#d32f2f',
    label: 'Critical',
  },
};

const StyledCard = styled(Card, {
  shouldForwardProp: (prop) => !['notificationType', 'isRead', 'variant'].includes(prop as string),
})<{ notificationType: string; isRead: boolean; variant: string }>(({ theme, notificationType, isRead, variant }) => {
  const config = notificationConfig[notificationType as keyof typeof notificationConfig];
  
  return {
    border: '1px solid',
    borderColor: theme.palette.divider,
    borderRadius: theme.shape.borderRadius,
    marginBottom: theme.spacing(1),
    backgroundColor: isRead ? theme.palette.background.paper : config.backgroundColor,
    borderLeft: `4px solid ${config.color}`,
    opacity: isRead ? 0.7 : 1,
    transition: theme.transitions.create(['opacity', 'backgroundColor']),
    
    '&:hover': {
      backgroundColor: theme.palette.action.hover,
      opacity: 1,
    },
    
    ...(variant === 'compact' && {
      padding: theme.spacing(1),
      '& .MuiCardContent-root': {
        padding: theme.spacing(1),
        '&:last-child': {
          paddingBottom: theme.spacing(1),
        },
      },
    }),
    
    ...(variant === 'banner' && {
      borderRadius: 0,
      marginBottom: 0,
      borderLeft: `6px solid ${config.color}`,
    }),
    
    ...(theme.sizing === 'compact' && {
      '& .MuiCardContent-root': {
        padding: theme.spacing(1.5),
        '&:last-child': {
          paddingBottom: theme.spacing(1.5),
        },
      },
    }),
  };
});

const NotificationAvatar = styled(Avatar, {
  shouldForwardProp: (prop) => !['notificationType'].includes(prop as string),
})<{ notificationType: string }>(({ theme, notificationType }) => {
  const config = notificationConfig[notificationType as keyof typeof notificationConfig];
  
  return {
    backgroundColor: config.color,
    width: theme.sizing === 'compact' ? 32 : 40,
    height: theme.sizing === 'compact' ? 32 : 40,
    '& .MuiSvgIcon-root': {
      fontSize: theme.sizing === 'compact' ? '1rem' : '1.25rem',
    },
  };
});

export default function NotificationItem({
  id,
  title,
  message,
  type,
  priority,
  timestamp,
  read,
  actionable = false,
  actionLabel,
  onAction,
  onDismiss,
  onMarkAsRead,
  variant = 'card',
  sx,
}: NotificationItemProps) {
  const theme = useTheme();
  const config = notificationConfig[type];
  const priorityInfo = priorityConfig[priority];
  const IconComponent = config.icon;

  const handleAction = () => {
    onAction?.(id);
  };

  const handleDismiss = () => {
    onDismiss?.(id);
  };

  const handleClick = () => {
    if (!read) {
      onMarkAsRead?.(id);
    }
  };

  const formatTimestamp = (date: Date) => {
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours}h ago`;
    
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 7) return `${diffInDays}d ago`;
    
    return date.toLocaleDateString();
  };

  return (
    <StyledCard
      notificationType={type}
      isRead={read}
      variant={variant}
      onClick={handleClick}
      sx={{ cursor: 'pointer', ...sx }}
    >
      <CardContent>
        <Stack direction="row" spacing={2} alignItems="flex-start">
          <NotificationAvatar notificationType={type}>
            <IconComponent />
          </NotificationAvatar>
          
          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 1 }}>
              <Typography
                variant="subtitle1"
                sx={{
                  fontWeight: read ? 400 : 600,
                  fontSize: theme.sizing === 'compact' ? '0.875rem' : '1rem',
                  color: read ? 'text.secondary' : 'text.primary',
                }}
              >
                {title}
              </Typography>
              
              <Stack direction="row" spacing={1} alignItems="center">
                <Chip
                  label={priorityInfo.label}
                  size="small"
                  sx={{
                    backgroundColor: priorityInfo.color,
                    color: 'white',
                    fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
                    height: theme.sizing === 'compact' ? 18 : 20,
                  }}
                />
                {onDismiss && (
                  <IconButton
                    size="small"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDismiss();
                    }}
                    sx={{
                      padding: theme.sizing === 'compact' ? theme.spacing(0.25) : theme.spacing(0.5),
                    }}
                  >
                    <CloseIcon fontSize="small" />
                  </IconButton>
                )}
              </Stack>
            </Stack>
            
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{
                fontSize: theme.sizing === 'compact' ? '0.75rem' : '0.875rem',
                mb: 1,
                lineHeight: 1.4,
              }}
            >
              {message}
            </Typography>
            
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{
                  fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
                }}
              >
                {formatTimestamp(timestamp)}
              </Typography>
              
              {actionable && actionLabel && (
                <Chip
                  label={actionLabel}
                  size="small"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleAction();
                  }}
                  sx={{
                    backgroundColor: config.color,
                    color: 'white',
                    fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
                    height: theme.sizing === 'compact' ? 20 : 24,
                    '&:hover': {
                      backgroundColor: config.color,
                      opacity: 0.8,
                    },
                  }}
                />
              )}
            </Stack>
          </Box>
        </Stack>
      </CardContent>
    </StyledCard>
  );
} 