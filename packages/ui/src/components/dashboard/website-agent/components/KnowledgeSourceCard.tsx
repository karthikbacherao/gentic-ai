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
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import LinearProgress from '@mui/material/LinearProgress';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Divider from '@mui/material/Divider';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import SyncIcon from '@mui/icons-material/Sync';
import ErrorIcon from '@mui/icons-material/Error';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import PauseIcon from '@mui/icons-material/Pause';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import SettingsIcon from '@mui/icons-material/Settings';
import VisibilityIcon from '@mui/icons-material/Visibility';
import { KnowledgeSource } from '../pages/demo-data/knowledgeData';

export interface KnowledgeSourceCardProps extends KnowledgeSource {
  onEdit?: (id: string) => void;
  onView?: (id: string) => void;
  onSettings?: (id: string) => void;
  onDelete?: (id: string) => void;
  onSync?: (id: string) => void;
}

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'active':
      return <CheckCircleIcon color="success" />;
    case 'syncing':
      return <SyncIcon color="primary" />;
    case 'error':
      return <ErrorIcon color="error" />;
    case 'inactive':
      return <PauseIcon color="action" />;
    default:
      return <CheckCircleIcon color="success" />;
  }
};

const getStatusColor = (status: string) => {
  switch (status) {
    case 'active':
      return 'success';
    case 'syncing':
      return 'primary';
    case 'error':
      return 'error';
    case 'inactive':
      return 'default';
    default:
      return 'success';
  }
};

const getTypeIcon = (type: string) => {
  const icons: { [key: string]: string } = {
    website: '🌐',
    document: '📄',
    database: '🗄️',
    api: '🔌',
    crm: '👥',
    'knowledge-base': '📚',
  };
  return icons[type] || '📄';
};

export default function KnowledgeSourceCard({
  id,
  name,
  type,
  status,
  description,
  url,
  lastSync,
  syncFrequency,
  documentCount,
  pageCount,
  recordCount,
  size,
  tags,
  connectedAgents,
  syncProgress,
  errorMessage,
  onEdit,
  onView,
  onSettings,
  onDelete,
  onSync,
}: KnowledgeSourceCardProps) {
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
      case 'view':
        onView?.(id);
        break;
      case 'settings':
        onSettings?.(id);
        break;
      case 'delete':
        onDelete?.(id);
        break;
      case 'sync':
        onSync?.(id);
        break;
    }
  };

  const getCountDisplay = () => {
    if (documentCount) return `${documentCount} documents`;
    if (pageCount) return `${pageCount} pages`;
    if (recordCount) return `${recordCount} records`;
    return '';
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
        {/* Header */}
        <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', mb: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Avatar
              sx={{ 
                width: 48, 
                height: 48, 
                fontSize: '1.5rem',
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
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                {getStatusIcon(status)}
                <Chip
                  label={status.charAt(0).toUpperCase() + status.slice(1)}
                  size="small"
                  color={getStatusColor(status) as any}
                  variant="outlined"
                  sx={{ fontSize: '0.75rem' }}
                />
              </Box>
            </Box>
          </Box>
          <IconButton
            size="small"
            onClick={handleMenuClick}
            aria-controls={open ? 'knowledge-source-menu' : undefined}
            aria-haspopup="true"
            aria-expanded={open ? 'true' : undefined}
          >
            <MoreVertIcon />
          </IconButton>
        </Box>

        {/* Description */}
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2, minHeight: 40 }}>
          {description}
        </Typography>

        {/* URL if available */}
        {url && (
          <Typography variant="caption" color="primary" sx={{ display: 'block', mb: 2 }}>
            {url}
          </Typography>
        )}

        {/* Sync Progress for syncing status */}
        {status === 'syncing' && syncProgress !== undefined && (
          <Box sx={{ mb: 2 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
              <Typography variant="caption" color="text.secondary">
                Syncing...
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {syncProgress}%
              </Typography>
            </Box>
            <LinearProgress variant="determinate" value={syncProgress} />
          </Box>
        )}

        {/* Error Message */}
        {status === 'error' && errorMessage && (
          <Alert severity="error" sx={{ mb: 2, py: 0 }}>
            <Typography variant="caption">{errorMessage}</Typography>
          </Alert>
        )}

        {/* Stats */}
        <Stack direction="row" spacing={2} sx={{ mb: 2 }}>
          {getCountDisplay() && (
            <Box>
              <Typography variant="caption" color="text.secondary" display="block">
                Content
              </Typography>
              <Typography variant="body2" fontWeight={600}>
                {getCountDisplay()}
              </Typography>
            </Box>
          )}
          {size && (
            <Box>
              <Typography variant="caption" color="text.secondary" display="block">
                Size
              </Typography>
              <Typography variant="body2" fontWeight={600}>
                {size}
              </Typography>
            </Box>
          )}
        </Stack>

        {/* Sync Info */}
        <Box sx={{ mb: 2 }}>
          <Typography variant="caption" color="text.secondary" display="block">
            Last sync: {lastSync}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Frequency: {syncFrequency}
          </Typography>
        </Box>

        {/* Tags */}
        <Box sx={{ mb: 2 }}>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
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
                label={`+${tags.length - 3} more`}
                size="small"
                variant="outlined"
                sx={{ fontSize: '0.7rem' }}
              />
            )}
          </Box>
        </Box>

        {/* Connected Agents */}
        <Box>
          <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>
            Connected Agents ({connectedAgents.length})
          </Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
            {connectedAgents.slice(0, 2).map((agent, index) => (
              <Chip
                key={index}
                label={agent}
                size="small"
                variant="outlined"
                sx={{ fontSize: '0.7rem' }}
              />
            ))}
            {connectedAgents.length > 2 && (
              <Chip
                label={`+${connectedAgents.length - 2} more`}
                size="small"
                variant="outlined"
                sx={{ fontSize: '0.7rem' }}
              />
            )}
          </Box>
        </Box>
      </CardContent>

      <Divider />

      <CardActions sx={{ p: 2, pt: 1 }}>
        <Button
          size="small"
          startIcon={<VisibilityIcon />}
          onClick={() => onView?.(id)}
          sx={{ flex: 1 }}
        >
          View Details
        </Button>
        <Button
          size="small"
          variant="outlined"
          startIcon={<SyncIcon />}
          onClick={() => onSync?.(id)}
          disabled={status === 'syncing'}
        >
          Sync
        </Button>
      </CardActions>

      {/* Menu */}
      <Menu
        id="knowledge-source-menu"
        anchorEl={anchorEl}
        open={open}
        onClose={handleMenuClose}
        MenuListProps={{
          'aria-labelledby': 'knowledge-source-button',
        }}
      >
        <MenuItem onClick={() => handleAction('edit')}>
          <EditIcon sx={{ mr: 1 }} fontSize="small" />
          Edit
        </MenuItem>
        <MenuItem onClick={() => handleAction('settings')}>
          <SettingsIcon sx={{ mr: 1 }} fontSize="small" />
          Settings
        </MenuItem>
        <MenuItem onClick={() => handleAction('sync')}>
          <SyncIcon sx={{ mr: 1 }} fontSize="small" />
          Sync Now
        </MenuItem>
        <Divider />
        <MenuItem onClick={() => handleAction('delete')} sx={{ color: 'error.main' }}>
          <DeleteIcon sx={{ mr: 1 }} fontSize="small" />
          Delete
        </MenuItem>
      </Menu>
    </Card>
  );
} 