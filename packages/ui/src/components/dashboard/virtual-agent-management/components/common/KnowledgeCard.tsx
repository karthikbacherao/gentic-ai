// @ts-nocheck
import React from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Chip,
  IconButton,
  Tooltip,
} from '@mui/material';
import {
  Lightbulb as LightbulbIcon,
  PriorityHigh as PriorityHighIcon,
  ContentCopy as CopyIcon,
} from '@mui/icons-material';

interface KnowledgeCardProps {
  title: string;
  content: string;
  priority: 'high' | 'medium' | 'low';
  category: string;
  triggerKeywords: string[];
  spacing?: 'compact' | 'dense' | 'standard';
}

const KnowledgeCard: React.FC<KnowledgeCardProps> = ({
  title,
  content,
  priority,
  category,
  triggerKeywords,
  spacing = 'standard',
}) => {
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

  const getPriorityColor = () => {
    switch (priority) {
      case 'high':
        return 'error';
      case 'medium':
        return 'warning';
      case 'low':
        return 'info';
      default:
        return 'default';
    }
  };

  const getPriorityIcon = () => {
    switch (priority) {
      case 'high':
        return <PriorityHighIcon fontSize="small" />;
      default:
        return <LightbulbIcon fontSize="small" />;
    }
  };

  const spacingConfig = getSpacingValue();

  const handleCopyContent = () => {
    navigator.clipboard.writeText(content);
  };

  return (
    <Card
      elevation={1}
      sx={{
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 2,
        mb: 1,
        '&:last-child': { mb: 0 },
      }}
    >
      <CardContent sx={{ p: spacingConfig.padding }}>
        {/* Header */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flex: 1 }}>
            <Box sx={{ color: `${getPriorityColor()}.main` }}>
              {getPriorityIcon()}
            </Box>
            <Typography
              variant="h6"
              sx={{
                fontSize: spacingConfig.titleSize,
                fontWeight: 600,
                lineHeight: 1.2,
              }}
            >
              {title}
            </Typography>
          </Box>
          <Tooltip title="Copy content">
            <IconButton size="small" onClick={handleCopyContent}>
              <CopyIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>

        {/* Tags */}
        <Box sx={{ display: 'flex', gap: 0.5, mb: 1.5, flexWrap: 'wrap' }}>
          <Chip
            label={priority.toUpperCase()}
            size="small"
            color={getPriorityColor() as any}
            variant="outlined"
          />
          <Chip
            label={category}
            size="small"
            variant="outlined"
            color="default"
          />
        </Box>

        {/* Content */}
        <Typography
          variant="body2"
          sx={{
            fontSize: spacingConfig.fontSize,
            lineHeight: 1.5,
            color: 'text.secondary',
            mb: 1,
          }}
        >
          {content}
        </Typography>

        {/* Trigger Keywords */}
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
          <Typography
            variant="caption"
            sx={{
              fontSize: '0.8rem',
              color: 'text.disabled',
              mr: 0.5,
            }}
          >
            Triggered by:
          </Typography>
          {triggerKeywords.map((keyword, index) => (
            <Chip
              key={index}
              label={keyword}
              size="small"
              variant="outlined"
              sx={{
                fontSize: '0.7rem',
                height: 20,
              }}
            />
          ))}
        </Box>
      </CardContent>
    </Card>
  );
};

export default KnowledgeCard; 