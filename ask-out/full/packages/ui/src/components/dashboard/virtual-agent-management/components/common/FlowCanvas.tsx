// @ts-nocheck
import React from 'react';
import { Box, Paper, Typography, Button } from '@mui/material';
import { Add } from '@mui/icons-material';

interface FlowCanvasProps {
  title?: string;
  height?: number;
  spacing?: 'compact' | 'dense' | 'standard';
  onNodeAdd?: () => void;
}

const FlowCanvas: React.FC<FlowCanvasProps> = ({
  title = 'Flow Builder',
  height = 500,
  spacing = 'standard',
  onNodeAdd,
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
      
      <Box 
        sx={{ 
          p: spacingConfig.padding, 
          height: height - 60,
          backgroundColor: '#fafafa',
          backgroundImage: `
            radial-gradient(circle at 25px 25px, #e0e0e0 2px, transparent 2px),
            radial-gradient(circle at 75px 75px, #e0e0e0 2px, transparent 2px)
          `,
          backgroundSize: '100px 100px',
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Box sx={{ textAlign: 'center' }}>
          <Typography
            variant="body1"
            color="text.secondary"
            sx={{ mb: 2, fontSize: spacingConfig.fontSize }}
          >
            Drag nodes from the palette to start building your flow
          </Typography>
          <Button
            variant="outlined"
            startIcon={<Add />}
            onClick={onNodeAdd}
            sx={{ fontSize: spacing === 'compact' ? '0.75rem' : '0.875rem' }}
          >
            Add Node
          </Button>
        </Box>
      </Box>
    </Paper>
  );
};

export default FlowCanvas; 