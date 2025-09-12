// @ts-nocheck
import React from 'react';
import { Card, CardContent, Typography, Box, Chip } from '@mui/material';
import { TrendingUp, TrendingDown } from '@mui/icons-material';

interface KPICardProps {
  title: string;
  value: string | number;
  trend?: string;
  icon?: React.ReactNode;
  color?: 'primary' | 'secondary' | 'success' | 'error' | 'warning' | 'info';
  variant?: 'elevation' | 'outlined';
  spacing?: 'compact' | 'dense' | 'standard';
}

const KPICard: React.FC<KPICardProps> = ({
  title,
  value,
  trend,
  icon,
  color = 'primary',
  variant = 'elevation',
  spacing = 'standard',
}) => {
  const isPositiveTrend = trend && (trend.includes('+') || trend.includes('up'));
  const isNegativeTrend = trend && (trend.includes('-') || trend.includes('down'));

  const getSpacingValue = () => {
    switch (spacing) {
      case 'compact':
        return 1;
      case 'dense':
        return 1.5;
      case 'standard':
      default:
        return 2;
    }
  };

  return (
    <Card 
      variant={variant} 
      sx={{ 
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        '&:hover': {
          boxShadow: (theme) => theme.shadows[8],
          transform: 'translateY(-2px)',
          transition: 'all 0.3s ease-in-out',
        },
      }}
    >
      <CardContent sx={{ p: getSpacingValue(), flexGrow: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
          <Typography 
            variant="body2" 
            color="text.secondary" 
            sx={{ 
              fontSize: spacing === 'compact' ? '0.75rem' : '0.875rem',
              fontWeight: 500,
            }}
          >
            {title}
          </Typography>
          {icon && (
            <Box sx={{ color: `${color}.main` }}>
              {icon}
            </Box>
          )}
        </Box>
        
        <Typography 
          variant="h4" 
          component="div" 
          sx={{ 
            fontWeight: 'bold',
            fontSize: spacing === 'compact' ? '1.5rem' : spacing === 'dense' ? '1.75rem' : '2rem',
            mb: 1,
          }}
        >
          {value}
        </Typography>
        
        {trend && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            {isPositiveTrend ? (
              <TrendingUp sx={{ color: 'success.main', fontSize: '1rem' }} />
            ) : isNegativeTrend ? (
              <TrendingDown sx={{ color: 'error.main', fontSize: '1rem' }} />
            ) : null}
            <Chip
              label={trend}
              size="small"
              color={isPositiveTrend ? 'success' : isNegativeTrend ? 'error' : 'default'}
              variant="outlined"
              sx={{ 
                fontSize: spacing === 'compact' ? '0.625rem' : '0.75rem',
                height: spacing === 'compact' ? '20px' : '24px',
              }}
            />
          </Box>
        )}
      </CardContent>
    </Card>
  );
};

export default KPICard; 