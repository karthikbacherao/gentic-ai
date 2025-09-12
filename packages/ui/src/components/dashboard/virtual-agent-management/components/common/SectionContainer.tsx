// @ts-nocheck
import React from 'react';
import { Card, CardContent, Typography, Box } from '@mui/material';

interface SectionContainerProps {
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  spacing?: 'compact' | 'dense' | 'standard';
  variant?: 'elevation' | 'outlined';
  elevation?: number;
}

const SectionContainer: React.FC<SectionContainerProps> = ({
  title,
  subtitle,
  children,
  spacing = 'standard',
  variant = 'outlined',
  elevation = 0,
}) => {
  const getSpacingValue = () => {
    switch (spacing) {
      case 'compact':
        return { padding: 1.5, marginBottom: 1.5 };
      case 'dense':
        return { padding: 2, marginBottom: 2 };
      case 'standard':
      default:
        return { padding: 3, marginBottom: 3 };
    }
  };

  const spacingConfig = getSpacingValue();

  return (
    <Card 
      variant={variant} 
      elevation={elevation}
      sx={{ 
        mb: spacingConfig.marginBottom,
        '&:last-child': {
          mb: 0,
        },
      }}
    >
      {(title || subtitle) && (
        <Box sx={{ 
          p: spacingConfig.padding, 
          pb: spacing === 'compact' ? 1 : 1.5,
          borderBottom: '1px solid',
          borderColor: 'divider',
        }}>
          {title && (
            <Typography 
              variant="h6" 
              sx={{ 
                fontSize: spacing === 'compact' ? '1rem' : '1.25rem',
                fontWeight: 600,
                mb: subtitle ? 0.5 : 0,
              }}
            >
              {title}
            </Typography>
          )}
          {subtitle && (
            <Typography 
              variant="body2" 
              color="text.secondary"
              sx={{ 
                fontSize: spacing === 'compact' ? '0.75rem' : '0.875rem',
              }}
            >
              {subtitle}
            </Typography>
          )}
        </Box>
      )}
      <CardContent sx={{ p: spacingConfig.padding, pt: (title || subtitle) ? spacingConfig.padding : spacingConfig.padding }}>
        {children}
      </CardContent>
    </Card>
  );
};

export default SectionContainer; 