// @ts-nocheck
"use client";

import * as React from 'react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardActions from '@mui/material/CardActions';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Avatar from '@mui/material/Avatar';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import { getTemplateIcon } from '../../ai-agent/utils/agentTypeIcon';
import { AgentTemplate } from '../pages/demo-data/agentsData';

export interface TemplateCardProps {
  template: AgentTemplate;
  onSelect?: (template: AgentTemplate) => void;
  selected?: boolean;
}

export default function TemplateCard({
  template,
  onSelect,
  selected = false,
}: TemplateCardProps) {
  return (
    <Card
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        cursor: 'pointer',
        border: selected ? '2px solid' : '1px solid',
        borderColor: selected ? 'primary.main' : 'divider',
        '&:hover': {
          boxShadow: (theme) => theme.shadows[8],
          transform: 'translateY(-2px)',
          transition: 'all 0.2s ease-in-out',
        },
      }}
      onClick={() => onSelect?.(template)}
    >
      <CardContent sx={{ flexGrow: 1, p: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
          <Avatar
            sx={{ 
              width: 48, 
              height: 48, 
              bgcolor: 'primary.main',
              color: 'primary.contrastText'
            }}
          >
            {getTemplateIcon(template)}
          </Avatar>
          <Box>
            <Typography variant="h6" component="div" sx={{ fontWeight: 600, mb: 0.5 }}>
              {template.name}
            </Typography>
            <Chip
              label={template.category}
              size="small"
              variant="outlined"
              sx={{ fontSize: '0.75rem' }}
            />
          </Box>
        </Box>

        <Typography variant="body2" color="text.secondary" sx={{ mb: 2, minHeight: 40 }}>
          {template.description}
        </Typography>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
          <AccessTimeIcon fontSize="small" color="action" />
          <Typography variant="caption" color="text.secondary">
            Setup time: {template.estimatedSetupTime}
          </Typography>
        </Box>

        <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
          Key Features:
        </Typography>
        <List dense sx={{ py: 0 }}>
          {template.features.slice(0, 3).map((feature, index) => (
            <ListItem key={index} sx={{ py: 0, px: 0 }}>
              <ListItemIcon sx={{ minWidth: 24 }}>
                <CheckCircleIcon fontSize="small" color="success" />
              </ListItemIcon>
              <ListItemText
                primary={feature}
                primaryTypographyProps={{ fontSize: '0.75rem' }}
              />
            </ListItem>
          ))}
          {template.features.length > 3 && (
            <ListItem sx={{ py: 0, px: 0 }}>
              <ListItemText
                primary={`+${template.features.length - 3} more features`}
                primaryTypographyProps={{ 
                  fontSize: '0.75rem', 
                  color: 'text.secondary',
                  fontStyle: 'italic'
                }}
              />
            </ListItem>
          )}
        </List>

        <Box sx={{ mt: 2 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
            Use Cases:
          </Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
            {template.useCases.slice(0, 2).map((useCase, index) => (
              <Chip
                key={index}
                label={useCase}
                size="small"
                variant="outlined"
                sx={{ fontSize: '0.7rem' }}
              />
            ))}
            {template.useCases.length > 2 && (
              <Chip
                label={`+${template.useCases.length - 2} more`}
                size="small"
                variant="outlined"
                sx={{ fontSize: '0.7rem' }}
              />
            )}
          </Box>
        </Box>
      </CardContent>

      <CardActions sx={{ p: 2, pt: 0 }}>
        <Button
          variant={selected ? "contained" : "outlined"}
          fullWidth
          onClick={() => onSelect?.(template)}
          sx={{ 
            fontWeight: 600,
            textTransform: 'none'
          }}
        >
          {selected ? 'Selected' : 'Use This Template'}
        </Button>
      </CardActions>
    </Card>
  );
} 