// @ts-nocheck
import React from 'react';
import { BarChart as MuiBarChart } from '@mui/x-charts/BarChart';
import { Box, Paper, Typography } from '@mui/material';

interface BarChartProps {
  data: any[];
  xAxis: any[];
  series: any[];
  title?: string;
  height?: number;
  colors?: string[];
  spacing?: 'compact' | 'dense' | 'standard';
}

const BarChart: React.FC<BarChartProps> = ({
  data,
  xAxis,
  series,
  title,
  height = 300,
  colors = ['#8884d8', '#82ca9d', '#ffc658', '#ff7300', '#8dd1e1'],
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
        <MuiBarChart
          dataset={data}
          colors={colors}
          xAxis={xAxis}
          yAxis={[{ width: 50 }]}
          series={series}
          height={height - spacingConfig.padding * 2}
        />
      </Box>
    </Paper>
  );
};

export default BarChart; 