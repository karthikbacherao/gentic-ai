// @ts-nocheck
"use client";

import * as React from 'react';
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Chip from '@mui/material/Chip';
import Collapse from '@mui/material/Collapse';
import { styled } from '@mui/material/styles';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import NotificationsIcon from '@mui/icons-material/Notifications';
import WarningIcon from '@mui/icons-material/Warning';
import InfoIcon from '@mui/icons-material/Info';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import PriorityHighIcon from '@mui/icons-material/PriorityHigh';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import BookmarkIcon from '@mui/icons-material/Bookmark';
import BookmarkBorderIcon from '@mui/icons-material/BookmarkBorder';

export interface RegulatoryUpdate {
  id: string;
  title: string;
  summary: string;
  description: string;
  category: 'roc' | 'tax' | 'gst' | 'sebi' | 'rbi' | 'other';
  priority: 'low' | 'medium' | 'high' | 'critical';
  impact: 'low' | 'medium' | 'high';
  effectiveDate: Date;
  publishedDate: Date;
  source: string;
  sourceUrl?: string;
  affectedCompanies?: string[];
  actionRequired?: string;
  complianceDeadline?: Date;
  tags?: string[];
}

export interface RegulatoryUpdateCardProps {
  update: RegulatoryUpdate;
  onReadMore?: (update: RegulatoryUpdate) => void;
  onBookmark?: (updateId: string, bookmarked: boolean) => void;
  onDismiss?: (updateId: string) => void;
  bookmarked?: boolean;
  variant?: 'compact' | 'detailed';
  sx?: any;
}

const categoryConfig = {
  roc: {
    color: '#1976d2',
    label: 'ROC',
    icon: PriorityHighIcon,
  },
  tax: {
    color: '#388e3c',
    label: 'Tax',
    icon: WarningIcon,
  },
  gst: {
    color: '#7b1fa2',
    label: 'GST',
    icon: CheckCircleIcon,
  },
  sebi: {
    color: '#ff6f00',
    label: 'SEBI',
    icon: InfoIcon,
  },
  rbi: {
    color: '#607d8b',
    label: 'RBI',
    icon: NotificationsIcon,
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
    label: 'Low Priority',
  },
  medium: {
    color: '#ff9800',
    label: 'Medium Priority',
  },
  high: {
    color: '#f44336',
    label: 'High Priority',
  },
  critical: {
    color: '#d32f2f',
    label: 'Critical',
  },
};

const impactConfig = {
  low: {
    color: '#4caf50',
    label: 'Low Impact',
  },
  medium: {
    color: '#ff9800',
    label: 'Medium Impact',
  },
  high: {
    color: '#f44336',
    label: 'High Impact',
  },
};

const StyledCard = styled(Card, {
  shouldForwardProp: (prop) => !['updatePriority', 'variant'].includes(prop as string),
})<{ updatePriority: string; variant: string }>(({ theme, updatePriority, variant }) => {
  const priorityInfo = priorityConfig[updatePriority as keyof typeof priorityConfig];
  
  return {
    border: '1px solid',
    borderColor: theme.palette.divider,
    borderRadius: theme.shape.borderRadius,
    marginBottom: theme.spacing(2),
    backgroundColor: theme.palette.background.paper,
    borderLeft: `4px solid ${priorityInfo.color}`,
    
    '&:hover': {
      backgroundColor: theme.palette.action.hover,
      boxShadow: theme.shadows[2],
    },
    
    ...(variant === 'compact' && {
      '& .MuiCardContent-root': {
        padding: theme.spacing(1.5),
      },
    }),
    
    ...(theme.sizing === 'compact' && {
      '& .MuiCardContent-root': {
        padding: theme.spacing(1.5),
      },
    }),
  };
});

export default function RegulatoryUpdateCard({
  update,
  onReadMore,
  onBookmark,
  onDismiss,
  bookmarked = false,
  variant = 'detailed',
  sx,
}: RegulatoryUpdateCardProps) {
  const theme = useTheme();
  const [expanded, setExpanded] = React.useState(false);
  
  const categoryInfo = categoryConfig[update.category];
  const priorityInfo = priorityConfig[update.priority];
  const impactInfo = impactConfig[update.impact];
  const CategoryIcon = categoryInfo.icon;

  const handleExpandToggle = () => {
    setExpanded(!expanded);
  };

  const handleBookmark = () => {
    onBookmark?.(update.id, !bookmarked);
  };

  const handleReadMore = () => {
    onReadMore?.(update);
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString();
  };

  const getDaysUntilEffective = () => {
    const now = new Date();
    const diffTime = update.effectiveDate.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const getDaysUntilDeadline = () => {
    if (!update.complianceDeadline) return null;
    const now = new Date();
    const diffTime = update.complianceDeadline.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const daysUntilEffective = getDaysUntilEffective();
  const daysUntilDeadline = getDaysUntilDeadline();

  return (
    <StyledCard updatePriority={update.priority} variant={variant} sx={sx}>
      <CardContent>
        {/* Header */}
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 2 }}>
          <Stack direction="row" alignItems="center" spacing={1} sx={{ flexGrow: 1 }}>
            <CategoryIcon sx={{ color: categoryInfo.color }} />
            <Box sx={{ flexGrow: 1, minWidth: 0 }}>
              <Typography
                variant="h6"
                sx={{
                  fontSize: theme.sizing === 'dense' ? '1rem' : theme.sizing === 'compact' ? '0.875rem' : '1.125rem',
                  fontWeight: 600,
                  lineHeight: 1.3,
                }}
              >
                {update.title}
              </Typography>
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{
                  fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
                }}
              >
                Published: {formatDate(update.publishedDate)} | Source: {update.source}
              </Typography>
            </Box>
          </Stack>
          
          <Stack direction="row" spacing={0.5}>
            {onBookmark && (
              <IconButton
                size="small"
                onClick={handleBookmark}
                sx={{
                  padding: theme.sizing === 'compact' ? theme.spacing(0.25) : theme.spacing(0.5),
                }}
              >
                {bookmarked ? <BookmarkIcon fontSize="small" /> : <BookmarkBorderIcon fontSize="small" />}
              </IconButton>
            )}
            
            {onDismiss && (
              <IconButton
                size="small"
                onClick={() => onDismiss(update.id)}
                sx={{
                  padding: theme.sizing === 'compact' ? theme.spacing(0.25) : theme.spacing(0.5),
                }}
              >
                <ExpandLessIcon fontSize="small" />
              </IconButton>
            )}
          </Stack>
        </Stack>

        {/* Priority and Impact Chips */}
        <Stack direction="row" spacing={1} sx={{ mb: 2, flexWrap: 'wrap', gap: 1 }}>
          <Chip
            label={categoryInfo.label}
            size="small"
            sx={{
              backgroundColor: categoryInfo.color,
              color: 'white',
              fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
            }}
          />
          <Chip
            label={priorityInfo.label}
            size="small"
            sx={{
              backgroundColor: priorityInfo.color,
              color: 'white',
              fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
            }}
          />
          <Chip
            label={impactInfo.label}
            size="small"
            variant="outlined"
            sx={{
              borderColor: impactInfo.color,
              color: impactInfo.color,
              fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
            }}
          />
        </Stack>

        {/* Summary */}
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{
            fontSize: theme.sizing === 'compact' ? '0.75rem' : '0.875rem',
            lineHeight: 1.5,
            mb: 2,
          }}
        >
          {update.summary}
        </Typography>

        {/* Key Information */}
        <Stack spacing={1} sx={{ mb: 2 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{
                fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
              }}
            >
              Effective Date
            </Typography>
            <Typography
              variant="caption"
              sx={{
                fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
                fontWeight: 500,
                color: daysUntilEffective <= 30 ? '#f44336' : 'text.primary',
              }}
            >
              {formatDate(update.effectiveDate)}
              {daysUntilEffective > 0 && ` (${daysUntilEffective} days)`}
              {daysUntilEffective <= 0 && ' (Effective now)'}
            </Typography>
          </Stack>
          
          {update.complianceDeadline && (
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{
                  fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
                }}
              >
                Compliance Deadline
              </Typography>
              <Typography
                variant="caption"
                sx={{
                  fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
                  fontWeight: 500,
                  color: daysUntilDeadline && daysUntilDeadline <= 30 ? '#f44336' : 'text.primary',
                }}
              >
                {formatDate(update.complianceDeadline)}
                {daysUntilDeadline && daysUntilDeadline > 0 && ` (${daysUntilDeadline} days left)`}
                {daysUntilDeadline && daysUntilDeadline <= 0 && ' (Overdue)'}
              </Typography>
            </Stack>
          )}
        </Stack>

        {/* Tags */}
        {update.tags && update.tags.length > 0 && (
          <Stack direction="row" spacing={1} sx={{ mb: 2, flexWrap: 'wrap', gap: 1 }}>
            {update.tags.map((tag, index) => (
              <Chip
                key={index}
                label={tag}
                size="small"
                variant="outlined"
                sx={{
                  fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
                }}
              />
            ))}
          </Stack>
        )}

        {/* Expandable Content */}
        <Collapse in={expanded} timeout="auto" unmountOnExit>
          <Box sx={{ mt: 2, pt: 2, borderTop: 1, borderColor: 'divider' }}>
            <Typography
              variant="body2"
              sx={{
                fontSize: theme.sizing === 'compact' ? '0.75rem' : '0.875rem',
                lineHeight: 1.6,
                mb: 2,
              }}
            >
              {update.description}
            </Typography>
            
            {update.actionRequired && (
              <Box sx={{ mb: 2, p: 2, backgroundColor: '#fff3e0', borderRadius: 1 }}>
                <Typography
                  variant="subtitle2"
                  sx={{
                    fontSize: theme.sizing === 'compact' ? '0.875rem' : '1rem',
                    fontWeight: 600,
                    mb: 1,
                  }}
                >
                  Action Required
                </Typography>
                <Typography
                  variant="body2"
                  sx={{
                    fontSize: theme.sizing === 'compact' ? '0.75rem' : '0.875rem',
                  }}
                >
                  {update.actionRequired}
                </Typography>
              </Box>
            )}
            
            {update.affectedCompanies && update.affectedCompanies.length > 0 && (
              <Box sx={{ mb: 2 }}>
                <Typography
                  variant="subtitle2"
                  sx={{
                    fontSize: theme.sizing === 'compact' ? '0.875rem' : '1rem',
                    fontWeight: 600,
                    mb: 1,
                  }}
                >
                  Affected Companies
                </Typography>
                <Stack direction="row" spacing={1} flexWrap="wrap" gap={1}>
                  {update.affectedCompanies.map((company, index) => (
                    <Chip
                      key={index}
                      label={company}
                      size="small"
                      sx={{
                        fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
                      }}
                    />
                  ))}
                </Stack>
              </Box>
            )}
          </Box>
        </Collapse>

        {/* Actions */}
        <Stack direction="row" spacing={1} justifyContent="space-between" alignItems="center">
          <Button
            size="small"
            onClick={handleExpandToggle}
            endIcon={expanded ? <ExpandLessIcon /> : <ExpandMoreIcon />}
            sx={{
              fontSize: theme.sizing === 'compact' ? '0.75rem' : '0.875rem',
            }}
          >
            {expanded ? 'Show Less' : 'Show More'}
          </Button>
          
          <Stack direction="row" spacing={1}>
            {update.sourceUrl && (
              <Button
                size="small"
                variant="outlined"
                endIcon={<OpenInNewIcon />}
                onClick={() => window.open(update.sourceUrl, '_blank')}
                sx={{
                  fontSize: theme.sizing === 'compact' ? '0.75rem' : '0.875rem',
                }}
              >
                Source
              </Button>
            )}
            
            {onReadMore && (
              <Button
                size="small"
                variant="contained"
                onClick={handleReadMore}
                sx={{
                  fontSize: theme.sizing === 'compact' ? '0.75rem' : '0.875rem',
                }}
              >
                Read More
              </Button>
            )}
          </Stack>
        </Stack>
      </CardContent>
    </StyledCard>
  );
} 