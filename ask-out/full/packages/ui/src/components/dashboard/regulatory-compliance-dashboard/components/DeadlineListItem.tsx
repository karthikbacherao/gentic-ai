// @ts-nocheck
"use client";

import * as React from 'react';
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemSecondaryAction from '@mui/material/ListItemSecondaryAction';
import IconButton from '@mui/material/IconButton';
import Chip from '@mui/material/Chip';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import { styled } from '@mui/material/styles';
import EventIcon from '@mui/icons-material/Event';
import WarningIcon from '@mui/icons-material/Warning';
import ErrorIcon from '@mui/icons-material/Error';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import { ComplianceDeadline } from './ComplianceCalendar';

export interface DeadlineListItemProps {
  deadline: ComplianceDeadline;
  onDeadlineClick?: (deadline: ComplianceDeadline) => void;
  onActionClick?: (deadline: ComplianceDeadline, action: string) => void;
  showActions?: boolean;
  variant?: 'compact' | 'detailed';
  sx?: any;
}

const urgencyConfig = {
  low: {
    color: '#4caf50',
    icon: CheckCircleIcon,
    label: 'Low Priority',
  },
  medium: {
    color: '#ff9800',
    icon: EventIcon,
    label: 'Medium Priority',
  },
  high: {
    color: '#f44336',
    icon: WarningIcon,
    label: 'High Priority',
  },
  critical: {
    color: '#d32f2f',
    icon: ErrorIcon,
    label: 'Critical',
  },
};

const typeConfig = {
  roc: {
    color: '#1976d2',
    label: 'ROC',
  },
  tax: {
    color: '#388e3c',
    label: 'Tax',
  },
  gst: {
    color: '#7b1fa2',
    label: 'GST',
  },
  meeting: {
    color: '#ff6f00',
    label: 'Meeting',
  },
  other: {
    color: '#757575',
    label: 'Other',
  },
};

const StyledListItem = styled(ListItem, {
  shouldForwardProp: (prop) => !['urgency', 'isOverdue'].includes(prop as string),
})<{ urgency: 'low' | 'medium' | 'high' | 'critical'; isOverdue: boolean }>(({ theme, urgency, isOverdue }) => ({
  border: '1px solid',
  borderColor: theme.palette.divider,
  borderRadius: theme.shape.borderRadius,
  marginBottom: theme.spacing(1),
  backgroundColor: isOverdue ? theme.palette.error.light + '20' : theme.palette.background.paper,
  borderLeft: `4px solid ${urgencyConfig[urgency].color}`,
  
  '&:hover': {
    backgroundColor: theme.palette.action.hover,
  },
  
  // Ensure proper spacing for secondary action
  '& .MuiListItemSecondaryAction-root': {
    right: theme.spacing(1),
    top: '50%',
    transform: 'translateY(-50%)',
  },
  
  // Responsive text handling
  '& .MuiListItemText-root': {
    marginRight: theme.spacing(4), // Reduced space since status is now at bottom
    minWidth: 0, // Allow text to shrink
  },
  
  ...(theme.sizing === 'compact' && {
    padding: theme.spacing(1),
    '& .MuiListItemText-primary': {
      fontSize: '0.875rem',
    },
    '& .MuiListItemText-secondary': {
      fontSize: '0.75rem',
    },
  }),
}));

const UrgencyIndicator = styled(Box)<{ urgency: 'low' | 'medium' | 'high' | 'critical' }>(({ theme, urgency }) => ({
  width: 8,
  height: 8,
  borderRadius: '50%',
  backgroundColor: urgencyConfig[urgency].color,
  marginRight: theme.spacing(1),
  ...(theme.sizing === 'compact' && {
    width: 6,
    height: 6,
  }),
}));

export default function DeadlineListItem({
  deadline,
  onDeadlineClick,
  onActionClick,
  showActions = true,
  variant = 'detailed',
  sx,
}: DeadlineListItemProps) {
  const theme = useTheme();
  const config = urgencyConfig[deadline.urgency];
  const typeInfo = typeConfig[deadline.type];
  const IconComponent = config.icon;
  
  const isOverdue = deadline.status === 'overdue' || 
                   (deadline.status === 'pending' && new Date(deadline.dueDate) < new Date());
  
  const daysUntilDue = Math.ceil((new Date(deadline.dueDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
  
  const getDueText = () => {
    if (deadline.status === 'completed') {
      return 'Completed';
    }
    if (isOverdue) {
      return `Overdue by ${Math.abs(daysUntilDue)} days`;
    }
    if (daysUntilDue === 0) {
      return 'Due today';
    }
    if (daysUntilDue === 1) {
      return 'Due tomorrow';
    }
    if (daysUntilDue < 0) {
      return `Overdue by ${Math.abs(daysUntilDue)} days`;
    }
    return `Due in ${daysUntilDue} days`;
  };

  const getCompactDueText = () => {
    if (deadline.status === 'completed') {
      return 'Done';
    }
    if (isOverdue) {
      return `${Math.abs(daysUntilDue)}d overdue`;
    }
    if (daysUntilDue === 0) {
      return 'Today';
    }
    if (daysUntilDue === 1) {
      return 'Tomorrow';
    }
    if (daysUntilDue < 0) {
      return `${Math.abs(daysUntilDue)}d overdue`;
    }
    return `${daysUntilDue}d`;
  };

  const getStatusColor = () => {
    if (deadline.status === 'completed') return 'success';
    if (isOverdue) return 'error';
    if (daysUntilDue <= 3) return 'warning';
    return 'default';
  };

  const handleClick = () => {
    onDeadlineClick?.(deadline);
  };

  const handleActionClick = (action: string) => {
    onActionClick?.(deadline, action);
  };

  return (
    <StyledListItem
      urgency={deadline.urgency}
      isOverdue={isOverdue}
      onClick={handleClick}
      sx={{ cursor: 'pointer', ...sx }}
    >
      <ListItemIcon sx={{ minWidth: 40 }}>
        <IconComponent 
          sx={{ 
            color: config.color,
            fontSize: theme.sizing === 'compact' ? '1.25rem' : '1.5rem',
          }} 
        />
      </ListItemIcon>
      
      <ListItemText
        primary={
          <Stack 
            direction="row" 
            alignItems="center" 
            spacing={1}
            sx={{
              flexWrap: 'wrap',
              gap: 0.5,
              minWidth: 0, // Allow shrinking
            }}
          >
            <Typography
              variant="body1"
              sx={{
                fontWeight: 500,
                fontSize: theme.sizing === 'compact' ? '0.875rem' : '1rem',
                flex: 1,
                minWidth: 0, // Allow text to shrink
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {deadline.title}
            </Typography>
            <Chip
              label={typeInfo.label}
              size="small"
              sx={{
                backgroundColor: typeInfo.color,
                color: 'white',
                fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
                height: theme.sizing === 'compact' ? 20 : 24,
                flexShrink: 0, // Prevent chip from shrinking
              }}
            />
          </Stack>
        }
        secondary={
          variant === 'detailed' ? (
            <Stack spacing={0.5} component="span" sx={{ mt: 0.5 }}>
              <Typography
                variant="body2"
                color="text.secondary"
                component="span"
                sx={{
                  fontSize: theme.sizing === 'compact' ? '0.75rem' : '0.875rem',
                }}
              >
                {deadline.description}
              </Typography>
              <Stack 
                direction="row" 
                alignItems="center" 
                spacing={2}
                component="span"
                sx={{
                  flexWrap: 'wrap',
                  gap: 1,
                }}
              >
                <Typography
                  variant="caption"
                  color="text.secondary"
                  component="span"
                  sx={{
                    fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
                    flexShrink: 0,
                  }}
                >
                  Due: {deadline.dueDate.toLocaleDateString()}
                </Typography>
                <UrgencyIndicator urgency={deadline.urgency} />
                <Typography
                  variant="caption"
                  component="span"
                  sx={{
                    fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
                    flexShrink: 0,
                  }}
                >
                  {config.label}
                </Typography>
              </Stack>
              {/* Status at the bottom */}
              <Stack 
                direction="row" 
                alignItems="center" 
                spacing={1}
                component="span"
                sx={{
                  mt: 1,
                  pt: 1,
                  borderTop: '1px solid',
                  borderColor: 'divider',
                }}
              >
                <Chip
                  label={getDueText()}
                  size="small"
                  color={getStatusColor() as any}
                  variant={deadline.status === 'completed' ? 'filled' : 'outlined'}
                  component="span"
                  sx={{
                    fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
                    height: theme.sizing === 'compact' ? 20 : 24,
                    '& .MuiChip-label': {
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      maxWidth: { xs: 120, sm: 150, md: 200 },
                    },
                  }}
                />
              </Stack>
            </Stack>
          ) : (
            <Stack spacing={1} component="span">
              <Typography
                variant="body2"
                color="text.secondary"
                component="span"
                sx={{
                  fontSize: theme.sizing === 'compact' ? '0.75rem' : '0.875rem',
                }}
              >
                {deadline.dueDate.toLocaleDateString()}
              </Typography>
              {/* Status at the bottom for compact variant */}
              <Chip
                label={getDueText()}
                size="small"
                color={getStatusColor() as any}
                variant={deadline.status === 'completed' ? 'filled' : 'outlined'}
                component="span"
                sx={{
                  fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
                  height: theme.sizing === 'compact' ? 20 : 24,
                  alignSelf: 'flex-start',
                  '& .MuiChip-label': {
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    maxWidth: { xs: 120, sm: 150, md: 200 },
                  },
                }}
              />
            </Stack>
          )
        }
      />
      
      <ListItemSecondaryAction>
        {showActions && (
          <IconButton
            size="small"
            onClick={(e) => {
              e.stopPropagation();
              handleActionClick('more');
            }}
            sx={{
              flexShrink: 0,
              ...(theme.sizing === 'compact' && {
                padding: theme.spacing(0.5),
              }),
            }}
          >
            <MoreVertIcon fontSize="small" />
          </IconButton>
        )}
      </ListItemSecondaryAction>
    </StyledListItem>
  );
} 