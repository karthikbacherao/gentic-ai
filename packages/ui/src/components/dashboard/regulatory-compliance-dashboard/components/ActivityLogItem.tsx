// @ts-nocheck
"use client";

import * as React from 'react';
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import ListItemIcon from '@mui/material/ListItemIcon';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import Avatar from '@mui/material/Avatar';
import Chip from '@mui/material/Chip';
import { styled } from '@mui/material/styles';
import PersonIcon from '@mui/icons-material/Person';
import SmartToyIcon from '@mui/icons-material/SmartToy';
import SystemUpdateIcon from '@mui/icons-material/SystemUpdate';
import FileUploadIcon from '@mui/icons-material/FileUpload';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import WarningIcon from '@mui/icons-material/Warning';
import ErrorIcon from '@mui/icons-material/Error';
import InfoIcon from '@mui/icons-material/Info';

export interface ActivityLogItemProps {
  id: string;
  action: string;
  description: string;
  actor: 'user' | 'ai' | 'system';
  actorName?: string;
  timestamp: Date;
  type: 'info' | 'success' | 'warning' | 'error' | 'upload' | 'update';
  metadata?: Record<string, any>;
  variant?: 'compact' | 'detailed';
  sx?: any;
}

const activityConfig = {
  info: {
    icon: InfoIcon,
    color: '#2196f3',
  },
  success: {
    icon: CheckCircleIcon,
    color: '#4caf50',
  },
  warning: {
    icon: WarningIcon,
    color: '#ff9800',
  },
  error: {
    icon: ErrorIcon,
    color: '#f44336',
  },
  upload: {
    icon: FileUploadIcon,
    color: '#9c27b0',
  },
  update: {
    icon: SystemUpdateIcon,
    color: '#607d8b',
  },
};

const actorConfig = {
  user: {
    icon: PersonIcon,
    color: '#1976d2',
    label: 'User',
  },
  ai: {
    icon: SmartToyIcon,
    color: '#7b1fa2',
    label: 'AI Assistant',
  },
  system: {
    icon: SystemUpdateIcon,
    color: '#607d8b',
    label: 'System',
  },
};

const StyledListItem = styled(ListItem, {
  shouldForwardProp: (prop) => !['activityType', 'variant'].includes(prop as string),
})<{ activityType: string; variant: string }>(({ theme, activityType, variant }) => {
  const config = activityConfig[activityType as keyof typeof activityConfig];
  
  return {
    border: '1px solid',
    borderColor: theme.palette.divider,
    borderRadius: theme.shape.borderRadius,
    marginBottom: theme.spacing(1),
    backgroundColor: theme.palette.background.paper,
    borderLeft: `3px solid ${config.color}`,
    
    '&:hover': {
      backgroundColor: theme.palette.action.hover,
    },
    
    ...(variant === 'compact' && {
      padding: theme.spacing(1),
      '& .MuiListItemText-primary': {
        fontSize: '0.875rem',
      },
      '& .MuiListItemText-secondary': {
        fontSize: '0.75rem',
      },
    }),
    
    ...(theme.sizing === 'compact' && {
      padding: theme.spacing(1),
      '& .MuiListItemText-primary': {
        fontSize: '0.875rem',
      },
      '& .MuiListItemText-secondary': {
        fontSize: '0.75rem',
      },
    }),
  };
});

const ActivityAvatar = styled(Avatar, {
  shouldForwardProp: (prop) => !['actorType'].includes(prop as string),
})<{ actorType: string }>(({ theme, actorType }) => {
  const config = actorConfig[actorType as keyof typeof actorConfig];
  
  return {
    backgroundColor: config.color,
    width: theme.sizing === 'compact' ? 32 : 40,
    height: theme.sizing === 'compact' ? 32 : 40,
    '& .MuiSvgIcon-root': {
      fontSize: theme.sizing === 'compact' ? '1rem' : '1.25rem',
    },
  };
});

export default function ActivityLogItem({
  id,
  action,
  description,
  actor,
  actorName,
  timestamp,
  type,
  metadata,
  variant = 'detailed',
  sx,
}: ActivityLogItemProps) {
  const theme = useTheme();
  const activityInfo = activityConfig[type];
  const actorInfo = actorConfig[actor];
  const ActivityIcon = activityInfo.icon;
  const ActorIcon = actorInfo.icon;

  const formatTimestamp = (date: Date) => {
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours}h ago`;
    
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 7) return `${diffInDays}d ago`;
    
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const renderMetadata = () => {
    if (!metadata || Object.keys(metadata).length === 0) return null;

    return (
      <Stack direction="row" spacing={1} sx={{ mt: 1, flexWrap: 'wrap', gap: 1 }}>
        {Object.entries(metadata).map(([key, value]) => (
          <Chip
            key={key}
            label={`${key}: ${value}`}
            size="small"
            variant="outlined"
            sx={{
              fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
              height: theme.sizing === 'compact' ? 20 : 24,
            }}
          />
        ))}
      </Stack>
    );
  };

  return (
    <StyledListItem
      activityType={type}
      variant={variant}
      sx={sx}
    >
      <ListItemIcon sx={{ minWidth: 40 }}>
        <ActivityAvatar actorType={actor}>
          <ActorIcon />
        </ActivityAvatar>
      </ListItemIcon>
      
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Stack spacing={0.5}>
          <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 0.5 }}>
            <Typography
              variant="body1"
              sx={{
                fontWeight: 500,
                fontSize: theme.sizing === 'compact' ? '0.875rem' : '1rem',
              }}
            >
              {action}
            </Typography>
            <Chip
              label={actorInfo.label}
              size="small"
              sx={{
                backgroundColor: actorInfo.color,
                color: 'white',
                fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
                height: theme.sizing === 'compact' ? 20 : 24,
              }}
            />
            {actorName && actor === 'user' && (
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{
                  fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
                }}
              >
                ({actorName})
              </Typography>
            )}
          </Stack>
          
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{
              fontSize: theme.sizing === 'compact' ? '0.75rem' : '0.875rem',
              lineHeight: 1.4,
            }}
          >
            {description}
          </Typography>
          
          {variant === 'detailed' && renderMetadata()}
          
          <Stack direction="row" alignItems="center" spacing={2}>
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{
                fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
              }}
            >
              {formatTimestamp(timestamp)}
            </Typography>
            
            <Stack direction="row" alignItems="center" spacing={0.5}>
              <ActivityIcon
                sx={{
                  color: activityInfo.color,
                  fontSize: theme.sizing === 'compact' ? '0.875rem' : '1rem',
                }}
              />
              <Typography
                variant="caption"
                sx={{
                  color: activityInfo.color,
                  fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
                  textTransform: 'capitalize',
                }}
              >
                {type}
              </Typography>
            </Stack>
          </Stack>
        </Stack>
      </Box>
    </StyledListItem>
  );
} 