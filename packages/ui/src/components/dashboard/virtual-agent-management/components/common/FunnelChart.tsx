// @ts-nocheck
import React from 'react';
import { Box, Paper, Typography } from '@mui/material';

interface FunnelChartProps {
  data: Array<{ name: string; value: number; color?: string }>;
  title?: string;
  height?: number;
  spacing?: 'compact' | 'dense' | 'standard';
}

const FunnelChart: React.FC<FunnelChartProps> = ({
  data,
  title,
  height = 300,
  spacing = 'standard',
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

  // Simple funnel visualization
  const maxValue = Math.max(...data.map(item => item.value || 0));
  const totalValue = data.reduce((sum, item) => sum + (item.value || 0), 0);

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
      {title && (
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
      )}
      
      <Box sx={{ p: spacingConfig.padding, height }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'center' }}>
          {data.map((item, index) => {
            const itemValue = item.value || 0;
            const percentage = maxValue > 0 ? (itemValue / maxValue) * 100 : 0;
            const conversionRate = index < data.length - 1 && data[index + 1].value > 0
              ? ((itemValue / data[index + 1].value) * 100).toFixed(1)
              : null;
            
            return (
              <Box
                key={`${index}-${item.name || 'stage'}`}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  mb: 1,
                  position: 'relative',
                }}
              >
                <Box
                  sx={{
                    width: `${percentage}%`,
                    height: 40,
                    backgroundColor: item.color || '#8884d8',
                    borderRadius: 1,
                    display: 'flex',
                    alignItems: 'center',
                    px: 2,
                    transition: 'width 0.3s ease',
                    minWidth: '60px',
                  }}
                >
                  <Typography
                    variant="body2"
                    sx={{
                      color: 'white',
                      fontWeight: 600,
                      fontSize: spacing === 'compact' ? '0.75rem' : '0.875rem',
                    }}
                  >
                    {item.name}
                  </Typography>
                </Box>
                <Box sx={{ ml: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Typography
                    variant="body2"
                    sx={{
                      fontWeight: 600,
                      fontSize: spacing === 'compact' ? '0.75rem' : '0.875rem',
                    }}
                  >
                    {(item.value || 0).toLocaleString()}
                  </Typography>
                  {conversionRate && (
                    <Typography
                      variant="caption"
                      sx={{
                        color: 'text.secondary',
                        fontSize: spacing === 'compact' ? '0.625rem' : '0.75rem',
                      }}
                    >
                      ({conversionRate}%)
                    </Typography>
                  )}
                </Box>
              </Box>
            );
          })}
        </Box>
      </Box>
    </Paper>
  );
};

export default FunnelChart; 