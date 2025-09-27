// @ts-nocheck
"use client";

import * as React from 'react';
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import Checkbox from '@mui/material/Checkbox';
import IconButton from '@mui/material/IconButton';
import Collapse from '@mui/material/Collapse';
import Stack from '@mui/material/Stack';
import Chip from '@mui/material/Chip';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemSecondaryAction from '@mui/material/ListItemSecondaryAction';
import { styled } from '@mui/material/styles';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import WarningIcon from '@mui/icons-material/Warning';
import InfoIcon from '@mui/icons-material/Info';
import PriorityHighIcon from '@mui/icons-material/PriorityHigh';

export interface ChecklistItem {
  id: string;
  title: string;
  description: string;
  category: 'incorporation' | 'roc' | 'tax' | 'gst' | 'meeting' | 'other';
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'pending' | 'in_progress' | 'completed' | 'overdue';
  dueDate?: Date;
  completedDate?: Date;
  assignedTo?: string;
  notes?: string;
  documents?: Array<{
    name: string;
    url: string;
    uploadedAt: Date;
  }>;
  subItems?: ChecklistItem[];
}

export interface InteractiveChecklistProps {
  title: string;
  items: ChecklistItem[];
  onItemToggle?: (itemId: string, completed: boolean) => void;
  onItemClick?: (item: ChecklistItem) => void;
  onSubItemToggle?: (itemId: string, subItemId: string, completed: boolean) => void;
  variant?: 'compact' | 'detailed';
  showProgress?: boolean;
  sx?: any;
}

const categoryConfig = {
  incorporation: {
    color: '#1976d2',
    label: 'Incorporation',
    icon: InfoIcon,
  },
  roc: {
    color: '#388e3c',
    label: 'ROC',
    icon: PriorityHighIcon,
  },
  tax: {
    color: '#7b1fa2',
    label: 'Tax',
    icon: WarningIcon,
  },
  gst: {
    color: '#ff6f00',
    label: 'GST',
    icon: CheckCircleIcon,
  },
  meeting: {
    color: '#607d8b',
    label: 'Meeting',
    icon: InfoIcon,
  },
  other: {
    color: '#757575',
    label: 'Other',
    icon: InfoIcon,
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

const statusConfig = {
  pending: {
    color: '#757575',
    label: 'Pending',
  },
  in_progress: {
    color: '#ff9800',
    label: 'In Progress',
  },
  completed: {
    color: '#4caf50',
    label: 'Completed',
  },
  overdue: {
    color: '#f44336',
    label: 'Overdue',
  },
};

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

const StyledListItem = styled(ListItem, {
  shouldForwardProp: (prop) => !['itemStatus', 'itemPriority'].includes(prop as string),
})<{ itemStatus: string; itemPriority: string }>(({ theme, itemStatus, itemPriority }) => {
  const statusInfo = statusConfig[itemStatus as keyof typeof statusConfig];
  const priorityInfo = priorityConfig[itemPriority as keyof typeof priorityConfig];
  
  return {
    border: '1px solid',
    borderColor: theme.palette.divider,
    borderRadius: theme.shape.borderRadius,
    marginBottom: theme.spacing(1),
    backgroundColor: theme.palette.background.paper,
    borderLeft: `3px solid ${statusInfo.color}`,
    
    '&:hover': {
      backgroundColor: theme.palette.action.hover,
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
  };
});

export default function InteractiveChecklist({
  title,
  items,
  onItemToggle,
  onItemClick,
  onSubItemToggle,
  variant = 'detailed',
  showProgress = true,
  sx,
}: InteractiveChecklistProps) {
  const theme = useTheme();
  const [expandedItems, setExpandedItems] = React.useState<Set<string>>(new Set());

  const completedItems = items.filter(item => item.status === 'completed').length;
  const totalItems = items.length;
  const progressPercentage = totalItems > 0 ? (completedItems / totalItems) * 100 : 0;

  const handleItemToggle = (itemId: string, completed: boolean) => {
    onItemToggle?.(itemId, completed);
  };

  const handleSubItemToggle = (itemId: string, subItemId: string, completed: boolean) => {
    onSubItemToggle?.(itemId, subItemId, completed);
  };

  const handleItemClick = (item: ChecklistItem) => {
    onItemClick?.(item);
  };

  const handleExpandToggle = (itemId: string) => {
    setExpandedItems(prev => {
      const newSet = new Set(prev);
      if (newSet.has(itemId)) {
        newSet.delete(itemId);
      } else {
        newSet.add(itemId);
      }
      return newSet;
    });
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString();
  };

  const getDaysUntilDue = (dueDate: Date) => {
    const now = new Date();
    const diffTime = dueDate.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const renderChecklistItem = (item: ChecklistItem, isSubItem = false) => {
    const categoryInfo = categoryConfig[item.category];
    const priorityInfo = priorityConfig[item.priority];
    const statusInfo = statusConfig[item.status];
    const isExpanded = expandedItems.has(item.id);
    const hasSubItems = item.subItems && item.subItems.length > 0;
    const isCompleted = item.status === 'completed';

    return (
      <StyledListItem
        key={item.id}
        itemStatus={item.status}
        itemPriority={item.priority}
        sx={{ ml: isSubItem ? 4 : 0 }}
      >
        <ListItemIcon sx={{ minWidth: 40 }}>
          <Checkbox
            checked={isCompleted}
            onChange={(e) => handleItemToggle(item.id, e.target.checked)}
            onClick={(e) => e.stopPropagation()}
            sx={{
              color: statusInfo.color,
              '&.Mui-checked': {
                color: statusInfo.color,
              },
            }}
          />
        </ListItemIcon>
        
        <Box sx={{ flex: 1, minWidth: 0 }} onClick={() => handleItemClick(item)}>
          <Stack spacing={0.5}>
            <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 0.5 }}>
              <Typography
                variant="body1"
                sx={{
                  fontWeight: 500,
                  fontSize: theme.sizing === 'compact' ? '0.875rem' : '1rem',
                  textDecoration: isCompleted ? 'line-through' : 'none',
                  color: isCompleted ? 'text.secondary' : 'text.primary',
                }}
              >
                {item.title}
              </Typography>
              <Chip
                label={categoryInfo.label}
                size="small"
                sx={{
                  backgroundColor: categoryInfo.color,
                  color: 'white',
                  fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
                  height: theme.sizing === 'compact' ? 20 : 24,
                }}
              />
              <Chip
                label={priorityInfo.label}
                size="small"
                variant="outlined"
                sx={{
                  borderColor: priorityInfo.color,
                  color: priorityInfo.color,
                  fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
                  height: theme.sizing === 'compact' ? 20 : 24,
                }}
              />
            </Stack>
            
            {variant === 'detailed' ? (
              <>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{
                    fontSize: theme.sizing === 'compact' ? '0.75rem' : '0.875rem',
                    lineHeight: 1.4,
                  }}
                >
                  {item.description}
                </Typography>
                
                <Stack direction="row" alignItems="center" spacing={2}>
                  <Chip
                    label={statusInfo.label}
                    size="small"
                    sx={{
                      backgroundColor: statusInfo.color,
                      color: 'white',
                      fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
                      height: theme.sizing === 'compact' ? 18 : 20,
                    }}
                  />
                  
                  {item.dueDate && (
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{
                        fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
                      }}
                    >
                      Due: {formatDate(item.dueDate)}
                      {item.status === 'pending' && (
                        <span style={{ color: getDaysUntilDue(item.dueDate) <= 3 ? '#f44336' : 'inherit' }}>
                          {getDaysUntilDue(item.dueDate) > 0 
                            ? ` (${getDaysUntilDue(item.dueDate)} days left)`
                            : ` (${Math.abs(getDaysUntilDue(item.dueDate))} days overdue)`
                          }
                        </span>
                      )}
                    </Typography>
                  )}
                  
                  {item.assignedTo && (
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{
                        fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
                      }}
                    >
                      Assigned to: {item.assignedTo}
                    </Typography>
                  )}
                </Stack>
                
                {item.notes && (
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{
                      fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
                      fontStyle: 'italic',
                    }}
                  >
                    Note: {item.notes}
                  </Typography>
                )}
              </>
            ) : (
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{
                  fontSize: theme.sizing === 'compact' ? '0.75rem' : '0.875rem',
                }}
              >
                {item.description}
              </Typography>
            )}
          </Stack>
        </Box>
        
        <ListItemSecondaryAction>
          <Stack direction="row" alignItems="center" spacing={1}>
            {hasSubItems && (
              <IconButton
                size="small"
                onClick={() => handleExpandToggle(item.id)}
                sx={{
                  padding: theme.sizing === 'compact' ? theme.spacing(0.25) : theme.spacing(0.5),
                }}
              >
                {isExpanded ? <ExpandLessIcon /> : <ExpandMoreIcon />}
              </IconButton>
            )}
          </Stack>
        </ListItemSecondaryAction>
      </StyledListItem>
    );
  };

  return (
    <StyledCard sx={sx}>
      <CardContent>
        {/* Header */}
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
          <Typography
            variant="h6"
            sx={{
              fontSize: theme.sizing === 'dense' ? '1rem' : theme.sizing === 'compact' ? '0.875rem' : '1.125rem',
              fontWeight: 600,
            }}
          >
            {title}
          </Typography>
          
          {showProgress && (
            <Chip
              label={`${completedItems}/${totalItems} completed`}
              size="small"
              sx={{
                backgroundColor: progressPercentage === 100 ? '#4caf50' : '#ff9800',
                color: 'white',
                fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
              }}
            />
          )}
        </Stack>

        {/* Progress Bar */}
        {showProgress && (
          <Box sx={{ mb: 3 }}>
            <LinearProgress
              variant="determinate"
              value={progressPercentage}
              sx={{
                height: theme.sizing === 'compact' ? 6 : 8,
                borderRadius: theme.shape.borderRadius,
                backgroundColor: theme.palette.grey[200],
                '& .MuiLinearProgress-bar': {
                  backgroundColor: progressPercentage === 100 ? '#4caf50' : '#ff9800',
                  borderRadius: theme.shape.borderRadius,
                },
              }}
            />
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{
                fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
                mt: 0.5,
                display: 'block',
              }}
            >
              {Math.round(progressPercentage)}% Complete
            </Typography>
          </Box>
        )}

        {/* Checklist Items */}
        <List sx={{ p: 0 }}>
          {items.map(item => (
            <React.Fragment key={item.id}>
              {renderChecklistItem(item)}
              
              {/* Sub-items */}
              {item.subItems && item.subItems.length > 0 && (
                <Collapse in={expandedItems.has(item.id)} timeout="auto" unmountOnExit>
                  <List sx={{ p: 0 }}>
                    {item.subItems.map(subItem => renderChecklistItem(subItem, true))}
                  </List>
                </Collapse>
              )}
            </React.Fragment>
          ))}
        </List>
      </CardContent>
    </StyledCard>
  );
}

// Import LinearProgress
import LinearProgress from '@mui/material/LinearProgress'; 