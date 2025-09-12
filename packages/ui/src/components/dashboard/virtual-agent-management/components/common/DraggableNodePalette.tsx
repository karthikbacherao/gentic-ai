// @ts-nocheck
import React from 'react';
import {
  Box,
  Paper,
  Typography,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Divider,
} from '@mui/material';
import {
  Message,
  Api,
  Settings,
  Code,
  Storage,
  Psychology,
  Analytics,
  Security,
} from '@mui/icons-material';

interface NodeType {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  category: string;
}

interface DraggableNodePaletteProps {
  title?: string;
  height?: number;
  spacing?: 'compact' | 'dense' | 'standard';
  onNodeSelect?: (node: NodeType) => void;
}

const defaultNodes: NodeType[] = [
  {
    id: 'send-message',
    name: 'Send Message',
    description: 'Send a message to the user',
    icon: <Message />,
    category: 'Communication',
  },
  {
    id: 'api-call',
    name: 'API Call',
    description: 'Make an external API call',
    icon: <Api />,
    category: 'Integration',
  },
  {
    id: 'condition',
    name: 'Condition',
    description: 'Add conditional logic',
    icon: <Code />,
    category: 'Logic',
  },
  {
    id: 'database',
    name: 'Database',
    description: 'Store or retrieve data',
    icon: <Storage />,
    category: 'Data',
  },
  {
    id: 'ai-processor',
    name: 'AI Processor',
    description: 'Process with AI/ML',
    icon: <Psychology />,
    category: 'AI',
  },
  {
    id: 'analytics',
    name: 'Analytics',
    description: 'Track and analyze data',
    icon: <Analytics />,
    category: 'Analytics',
  },
  {
    id: 'security',
    name: 'Security Check',
    description: 'Verify security requirements',
    icon: <Security />,
    category: 'Security',
  },
  {
    id: 'settings',
    name: 'Settings',
    description: 'Configure parameters',
    icon: <Settings />,
    category: 'Configuration',
  },
];

const DraggableNodePalette: React.FC<DraggableNodePaletteProps> = ({
  title = 'Node Palette',
  height = 500,
  spacing = 'standard',
  onNodeSelect,
}) => {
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

  const groupedNodes = defaultNodes.reduce((acc, node) => {
    if (!acc[node.category]) {
      acc[node.category] = [];
    }
    acc[node.category].push(node);
    return acc;
  }, {} as Record<string, NodeType[]>);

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
          }}
        >
          {title}
        </Typography>
      </Box>
      
      <Box sx={{ height: height - 60, overflow: 'auto' }}>
        <List dense sx={{ p: 0 }}>
          {Object.entries(groupedNodes).map(([category, nodes], categoryIndex) => (
            <React.Fragment key={category}>
              {categoryIndex > 0 && <Divider />}
              <ListItem sx={{ py: 0.5 }}>
                <Typography
                  variant="subtitle2"
                  sx={{
                    fontSize: spacing === 'compact' ? '0.75rem' : '0.875rem',
                    fontWeight: 600,
                    color: 'text.secondary',
                    textTransform: 'uppercase',
                    letterSpacing: 0.5,
                  }}
                >
                  {category}
                </Typography>
              </ListItem>
              {nodes.map((node) => (
                <ListItem key={node.id} disablePadding>
                  <ListItemButton
                    dense
                    onClick={() => onNodeSelect?.(node)}
                    sx={{
                      '&:hover': {
                        backgroundColor: 'action.hover',
                      },
                    }}
                  >
                    <ListItemIcon sx={{ minWidth: 36 }}>
                      {React.cloneElement(node.icon as React.ReactElement, {
                        fontSize: spacing === 'compact' ? 'small' : 'medium',
                      })}
                    </ListItemIcon>
                    <ListItemText
                      primary={
                        <Typography
                          variant="body2"
                          sx={{
                            fontSize: spacing === 'compact' ? '0.75rem' : '0.875rem',
                            fontWeight: 500,
                          }}
                        >
                          {node.name}
                        </Typography>
                      }
                      secondary={
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{
                            fontSize: spacing === 'compact' ? '0.625rem' : '0.75rem',
                          }}
                        >
                          {node.description}
                        </Typography>
                      }
                    />
                  </ListItemButton>
                </ListItem>
              ))}
            </React.Fragment>
          ))}
        </List>
      </Box>
    </Paper>
  );
};

export default DraggableNodePalette; 