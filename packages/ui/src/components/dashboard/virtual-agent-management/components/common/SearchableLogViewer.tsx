// @ts-nocheck
import React, { useState, useMemo } from 'react';
import {
  Box,
  Paper,
  Typography,
  TextField,
  List,
  ListItem,
  ListItemText,
  Collapse,
  IconButton,
  Chip,
} from '@mui/material';
import { ExpandMore, ExpandLess, Search } from '@mui/icons-material';

interface LogEntry {
  id: string;
  timestamp: string;
  level: 'info' | 'warning' | 'error' | 'debug';
  message: string;
  details?: string;
  source?: string;
}

interface SearchableLogViewerProps {
  logs: LogEntry[];
  title?: string;
  height?: number;
  spacing?: 'compact' | 'dense' | 'standard';
  maxVisible?: number;
}

const SearchableLogViewer: React.FC<SearchableLogViewerProps> = ({
  logs,
  title = 'Log Viewer',
  height = 400,
  spacing = 'standard',
  maxVisible = 100,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());

  const getSpacingValue = () => {
    switch (spacing) {
      case 'compact':
        return { padding: 1, fontSize: '0.75rem' };
      case 'dense':
        return { padding: 1.5, fontSize: '0.875rem' };
      case 'standard':
      default:
        return { padding: 2, fontSize: '1rem' };
    }
  };

  const spacingConfig = getSpacingValue();

  const filteredLogs = useMemo(() => {
    if (!searchTerm) return logs.slice(0, maxVisible);
    
    return logs
      .filter(log => 
        log.message.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.source?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.level.toLowerCase().includes(searchTerm.toLowerCase())
      )
      .slice(0, maxVisible);
  }, [logs, searchTerm, maxVisible]);

  const getLevelColor = (level: string) => {
    switch (level) {
      case 'error':
        return 'error';
      case 'warning':
        return 'warning';
      case 'info':
        return 'info';
      case 'debug':
        return 'default';
      default:
        return 'default';
    }
  };

  const toggleExpanded = (id: string) => {
    const newExpanded = new Set(expandedItems);
    if (newExpanded.has(id)) {
      newExpanded.delete(id);
    } else {
      newExpanded.add(id);
    }
    setExpandedItems(newExpanded);
  };

  return (
    <Paper 
      elevation={0} 
      sx={{ 
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 2,
        overflow: 'hidden',
      }}
    >
      <Box sx={{ p: spacingConfig.padding, borderBottom: '1px solid', borderColor: 'divider' }}>
        <Typography 
          variant="h6" 
          sx={{ 
            fontSize: spacingConfig.fontSize,
            fontWeight: 600,
            mb: 1,
          }}
        >
          {title}
        </Typography>
        <TextField
          fullWidth
          size="small"
          placeholder="Search logs..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          InputProps={{
            startAdornment: <Search sx={{ mr: 1, fontSize: '1rem' }} />,
          }}
          sx={{ mb: 1 }}
        />
        <Typography variant="caption" color="text.secondary">
          Showing {filteredLogs.length} of {logs.length} logs
        </Typography>
      </Box>
      
      <Box sx={{ height: height - 120, overflow: 'auto' }}>
        <List dense sx={{ p: 0 }}>
          {filteredLogs.map((log) => (
            <React.Fragment key={log.id}>
              <ListItem
                sx={{
                  borderBottom: '1px solid',
                  borderColor: 'divider',
                  '&:hover': {
                    backgroundColor: 'action.hover',
                  },
                }}
              >
                <ListItemText
                  primary={
                    <React.Fragment>
                      <Chip
                        label={(log.level || 'info').toUpperCase()}
                        color={getLevelColor(log.level || 'info') as any}
                        size="small"
                        sx={{ fontSize: '0.625rem', height: 20, mr: 1 }}
                      />
                      <Typography
                        variant="body2"
                        component="span"
                        sx={{
                          fontSize: spacing === 'compact' ? '0.75rem' : '0.875rem',
                          fontWeight: 500,
                          mr: 1,
                        }}
                      >
                        {log.timestamp || 'Unknown time'}
                      </Typography>
                      {log.source && (
                        <Typography
                          variant="caption"
                          component="span"
                          color="text.secondary"
                          sx={{ fontSize: spacing === 'compact' ? '0.625rem' : '0.75rem' }}
                        >
                          [{log.source}]
                        </Typography>
                      )}
                    </React.Fragment>
                  }
                  secondary={
                    <React.Fragment>
                      <Typography
                        variant="body2"
                        component="span"
                        sx={{
                          fontSize: spacing === 'compact' ? '0.75rem' : '0.875rem',
                          color: 'text.primary',
                          display: 'block',
                        }}
                      >
                        {log.message || 'No message'}
                      </Typography>
                      {log.details && (
                        <IconButton
                          size="small"
                          onClick={() => toggleExpanded(log.id)}
                          sx={{ mt: 0.5 }}
                        >
                          {expandedItems.has(log.id) ? <ExpandLess /> : <ExpandMore />}
                        </IconButton>
                      )}
                    </React.Fragment>
                  }
                />
              </ListItem>
              {log.details && (
                <Collapse in={expandedItems.has(log.id)}>
                  <Box sx={{ p: 2, backgroundColor: 'grey.50', borderBottom: '1px solid', borderColor: 'divider' }}>
                    <Typography
                      variant="body2"
                      component="pre"
                      sx={{
                        fontSize: spacing === 'compact' ? '0.75rem' : '0.875rem',
                        fontFamily: 'monospace',
                        whiteSpace: 'pre-wrap',
                        wordBreak: 'break-word',
                        m: 0,
                      }}
                    >
                      {log.details}
                    </Typography>
                  </Box>
                </Collapse>
              )}
            </React.Fragment>
          ))}
        </List>
      </Box>
    </Paper>
  );
};

export default SearchableLogViewer; 