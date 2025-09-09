'use client';
import React from 'react';
import { SvgIcon, SvgIconProps } from '@mui/material';
import { FavIconCustomizations } from './customizations';

export interface FavIconProps {
  /**
   * The variant of the favicon component
   * @default 'standard'
   */
  variant?: 'standard' | 'compact' | 'elevated' | 'minimal';
  /**
   * The size of the favicon
   * @default 48
   */
  size?: number;
  /**
   * Additional props for the SvgIcon component
   */
  iconProps?: SvgIconProps;
  /**
   * Custom colors for the gradient
   */
  colors?: {
    primary?: string;
    secondary?: string;
    accent?: string;
  };
}

const defaultProps = {
  variant: 'standard' as const,
  size: 48,
  colors: {
    primary: '#4caf50',
    secondary: '#2196f3',
    accent: '#fff',
  },
};

// Create a custom EarthIcon component
const EarthIcon: React.FC<SvgIconProps> = (props) => (
  <SvgIcon {...props}>
    <defs>
      <linearGradient id="blueGreenGradient" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#4caf50" />
        <stop offset="100%" stopColor="#2196f3" />
      </linearGradient>
    </defs>
    <circle cx="12" cy="12" r="10" fill="url(#blueGreenGradient)" />
    <path
      d="M12 2a10 10 0 0 0-8.5 15.25c.25-.5.5-.75 1-1.25 1.5-1.5 4.25.25 5.5-1.5 1.5-2-1-3-1.5-4.25-.25-.75.25-1.75 1.25-2.25 1-.5 2.5-.25 3.75 0 2.25.5 3.25-1.5 5.25-.75a10 10 0 0 0-6.75-5.5z"
      fill="#fff"
    />
  </SvgIcon>
);

export const FavIcon: React.FC<FavIconProps> = (props) => {
  const {
    variant = defaultProps.variant,
    size = defaultProps.size,
    iconProps,
    colors = defaultProps.colors,
  } = props;

  const customizations = FavIconCustomizations[variant] || FavIconCustomizations.common;

  return (
    <EarthIcon
      style={{
        width: size,
        height: size,
        ...customizations.icon,
      }}
      {...iconProps}
    />
  );
};

FavIcon.defaultProps = defaultProps;

export default FavIcon; 