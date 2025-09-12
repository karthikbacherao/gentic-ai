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
import IconButton from '@mui/material/IconButton';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import EditIcon from '@mui/icons-material/Edit';
import PreviewIcon from '@mui/icons-material/Preview';
import SettingsIcon from '@mui/icons-material/Settings';
import ChatIcon from '@mui/icons-material/Chat';
import StorageIcon from '@mui/icons-material/Storage';
import WorkflowIcon from '@mui/icons-material/AccountTree';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';

export interface AgentCardProps {
  id: string;
  name: string;
  description: string;
  status: 'active' | 'inactive' | 'draft' | 'error';
  type: 'customer-support' | 'lead-generation' | 'hr-assistant' | 'sales-agent';
  website: string;
  conversations: number;
  satisfaction: number;
  lastActive: string;
  avatar?: string;
  tags?: string[];
  onEdit?: (id: string) => void;
  onPreview?: (id: string) => void;
  onSettings?: (id: string) => void;
  onDelete?: (id: string) => void;
}

const getStatusColor = (status: string) => {
  switch (status) {
    case 'active':
      return 'success';
    case 'inactive':
      return 'default';
    case 'draft':
      return 'warning';
    case 'error':
      return 'error';
    default:
      return 'default';
  }
};

const getTypeIcon = (type: string) => {
  switch (type) {
    case 'customer-support':
      return <ChatIcon />;
    case 'lead-generation':
      return <WorkflowIcon />;
    case 'hr-assistant':
      return <SettingsIcon />;
    case 'sales-agent':
      return <ChatIcon />;
    default:
      return <ChatIcon />;
  }
};

const getTypeLabel = (type: string) => {
  switch (type) {
    case 'customer-support':
      return 'Customer Support';
    case 'lead-generation':
      return 'Lead Generation';
    case 'hr-assistant':
      return 'HR Assistant';
    case 'sales-agent':
      return 'Sales Agent';
    default:
      return 'Agent';
  }
};

export default function AgentCard({
  id,
  name,
  description,
  status,
  type,
  website,
  conversations,
  satisfaction,
  lastActive,
  avatar,
  tags = [],
  onEdit,
  onPreview,
  onSettings,
  onDelete,
}: AgentCardProps) {
  const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);
  const open = Boolean(anchorEl);

  const handleMenuClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleAction = (action: string) => {
    handleMenuClose();
    switch (action) {
      case 'edit':
        onEdit?.(id);
        break;
      case 'preview':
        onPreview?.(id);
        break;
      case 'settings':
        onSettings?.(id);
        break;
      case 'delete':
        onDelete?.(id);
        break;
    }
  };

  return (
    <Card
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        '&:hover': {
          boxShadow: (theme) => theme.shadows[8],
          transform: 'translateY(-2px)',
          transition: 'all 0.2s ease-in-out',
        },
      }}
    >
      <CardContent sx={{ flexGrow: 1, p: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', mb: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Avatar
              sx={{ 
                width: 48, 
                height: 48, 
                bgcolor: 'primary.main',
                color: 'primary.contrastText'
              }}
            >
              {getTypeIcon(type)}
            </Avatar>
            <Box>
              <Typography variant="h6" component="div" sx={{ fontWeight: 600, mb: 0.5 }}>
                {name}
              </Typography>
              <Chip
                label={getTypeLabel(type)}
                size="small"
                variant="outlined"
                sx={{ fontSize: '0.75rem' }}
              />
            </Box>
          </Box>
          <IconButton
            size="small"
            onClick={handleMenuClick}
            aria-controls={open ? 'agent-menu' : undefined}
            aria-haspopup="true"
            aria-expanded={open ? 'true' : undefined}
          >
            <MoreVertIcon />
          </IconButton>
        </Box>

        <Typography variant="body2" color="text.secondary" sx={{ mb: 2, minHeight: 40 }}>
          {description}
        </Typography>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
          <Chip
            label={status}
            size="small"
            color={getStatusColor(status) as any}
            sx={{ textTransform: 'capitalize' }}
          />
          <Typography variant="caption" color="text.secondary">
            {website}
          </Typography>
        </Box>

        {tags.length > 0 && (
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mb: 2 }}>
            {tags.slice(0, 3).map((tag, index) => (
              <Chip
                key={index}
                label={tag}
                size="small"
                variant="outlined"
                sx={{ fontSize: '0.7rem' }}
              />
            ))}
            {tags.length > 3 && (
              <Chip
                label={`+${tags.length - 3}`}
                size="small"
                variant="outlined"
                sx={{ fontSize: '0.7rem' }}
              />
            )}
          </Box>
        )}

        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Box>
            <Typography variant="body2" color="text.secondary">
              Conversations
            </Typography>
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              {conversations.toLocaleString()}
            </Typography>
          </Box>
          <Box sx={{ textAlign: 'right' }}>
            <Typography variant="body2" color="text.secondary">
              Satisfaction
            </Typography>
            <Typography variant="h6" sx={{ fontWeight: 600, color: 'success.main' }}>
              {satisfaction}%
            </Typography>
          </Box>
        </Box>

        <Typography variant="caption" color="text.secondary">
          Last active: {lastActive}
        </Typography>
      </CardContent>

      <CardActions sx={{ p: 2, pt: 0 }}>
        <Button
          size="small"
          startIcon={<PreviewIcon />}
          onClick={() => onPreview?.(id)}
          sx={{ flex: 1 }}
        >
          Preview
        </Button>
        <Button
          size="small"
          startIcon={<EditIcon />}
          onClick={() => onEdit?.(id)}
          variant="outlined"
          sx={{ flex: 1 }}
        >
          Edit
        </Button>
      </CardActions>

      <Menu
        id="agent-menu"
        anchorEl={anchorEl}
        open={open}
        onClose={handleMenuClose}
        MenuListProps={{
          'aria-labelledby': 'agent-menu-button',
        }}
      >
        <MenuItem onClick={() => handleAction('preview')}>
          <ListItemIcon>
            <PreviewIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Preview</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => handleAction('edit')}>
          <ListItemIcon>
            <EditIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Edit</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => handleAction('settings')}>
          <ListItemIcon>
            <SettingsIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Settings</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => handleAction('delete')} sx={{ color: 'error.main' }}>
          <ListItemIcon>
            <SettingsIcon fontSize="small" sx={{ color: 'error.main' }} />
          </ListItemIcon>
          <ListItemText>Delete</ListItemText>
        </MenuItem>
      </Menu>
    </Card>
  );
} 