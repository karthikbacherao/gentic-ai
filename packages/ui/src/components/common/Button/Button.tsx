'use client';
import React, { useState } from 'react';
import { Button as MuiButton, ButtonProps as MuiButtonProps, CircularProgress, Box, BoxProps } from '@mui/material';
import { ButtonCustomizations } from './customizations';

export interface ButtonProps extends Omit<MuiButtonProps, 'variant'> {
  /**
   * The variant of the button
   * @default 'contained'
   */
  variant?: 'contained' | 'outlined' | 'text' | 'ghost';
  /**
   * The size of the button
   * @default 'medium'
   */
  size?: 'small' | 'medium' | 'large';
  /**
   * The color of the button
   * @default 'primary'
   */
  color?: 'primary' | 'secondary' | 'success' | 'error' | 'warning' | 'info';
  /**
   * Whether the button shows a loading state
   * @default false
   */
  loading?: boolean;
  /**
   * Loading text to show when loading is true
   */
  loadingText?: string;
  /**
   * Whether the button has rounded corners
   * @default false
   */
  rounded?: boolean;
  /**
   * Whether the button has a shadow
   * @default false
   */
  shadowed?: boolean;
  /**
   * Custom click handler that can return a promise
   */
  onClickHandler?: (event: React.MouseEvent<HTMLButtonElement>) => Promise<any>;
  /**
   * Additional styles for the container
   */
  containerSx?: BoxProps['sx'];
}

const defaultProps = {
  variant: 'contained' as const,
  size: 'medium' as const,
  color: 'primary' as const,
  loading: false,
  rounded: false,
  shadowed: false,
};

export const Button: React.FC<ButtonProps> = (props) => {
  const {
    variant = defaultProps.variant,
    size = defaultProps.size,
    color = defaultProps.color,
    loading: externalLoading = defaultProps.loading,
    loadingText,
    rounded = defaultProps.rounded,
    shadowed = defaultProps.shadowed,
    onClickHandler,
    containerSx,
    children,
    onClick,
    sx,
    ...otherProps
  } = props;

  const [internalLoading, setInternalLoading] = useState(false);
  const loading = externalLoading || internalLoading;

  const customizations = ButtonCustomizations[variant] || ButtonCustomizations.common;

  const handleClick = async (event: React.MouseEvent<HTMLButtonElement>) => {
    if (onClickHandler) {
      setInternalLoading(true);
      try {
        const resp = await onClickHandler(event);
        console.log(resp);
        if (resp?.status === 400) {
          setInternalLoading(false);
        }
      } catch (error) {
        console.error('Button click error:', error);
        setInternalLoading(false);
      }
    }
    if (onClick) {
      onClick(event);
    }
  };

  return (
    <Box sx={containerSx}>
      <MuiButton
        variant={variant === 'ghost' ? 'text' : variant}
        size={size}
        color={color}
        disabled={loading}
        onClick={handleClick}
        sx={{
          borderRadius: rounded ? '24px' : undefined,
          boxShadow: shadowed ? customizations.shadow : undefined,
          ...customizations.button,
          ...sx,
        }}
        {...otherProps}
      >
        {loading ? (
          <>
            <CircularProgress size={20} sx={{ mr: 1 }} />
            {loadingText || children}
          </>
        ) : (
          children
        )}
      </MuiButton>
    </Box>
  );
};

Button.defaultProps = defaultProps;

export default Button; 