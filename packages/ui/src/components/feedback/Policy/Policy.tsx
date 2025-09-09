'use client';
import React from 'react';
import { Container, Typography, Box, BoxProps } from '@mui/material';
import { PolicyCustomizations } from './customizations';

export interface PolicyProps {
  /**
   * The variant of the policy component
   * @default 'standard'
   */
  variant?: 'standard' | 'compact' | 'elevated' | 'minimal';
  /**
   * The title of the policy
   */
  title: string;
  /**
   * The policy content/data
   */
  data: string;
  /**
   * The maximum width of the container
   * @default 'sm'
   */
  maxWidth?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  /**
   * Whether to show a background color
   * @default true
   */
  showBackground?: boolean;
  /**
   * Whether to preserve whitespace and line breaks
   * @default true
   */
  preserveWhitespace?: boolean;
  /**
   * Additional styles for the container
   */
  containerSx?: BoxProps['sx'];
}

const defaultProps = {
  variant: 'standard' as const,
  maxWidth: 'sm' as const,
  showBackground: true,
  preserveWhitespace: true,
};

export const Policy: React.FC<PolicyProps> = (props) => {
  const {
    variant = defaultProps.variant,
    title,
    data,
    maxWidth = defaultProps.maxWidth,
    showBackground = defaultProps.showBackground,
    preserveWhitespace = defaultProps.preserveWhitespace,
    containerSx,
  } = props;

  const customizations = PolicyCustomizations[variant] || PolicyCustomizations.common;

  return (
    <Container 
      maxWidth={maxWidth} 
      sx={{
        ...customizations.container,
        ...(showBackground && customizations.background),
        ...containerSx,
      }}
    >
      <Typography 
        variant="h1" 
        sx={customizations.title}
      >
        {title}
      </Typography>
      <Typography 
        variant="body1" 
        sx={{
          ...customizations.content,
          ...(preserveWhitespace && {
            wordWrap: 'break-word',
            whiteSpace: 'pre-line',
          }),
        }}
      >
        {data}
      </Typography>
    </Container>
  );
};

Policy.defaultProps = defaultProps;

export default Policy; 