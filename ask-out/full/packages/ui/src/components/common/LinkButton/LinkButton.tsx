'use client';
import React, { useState } from 'react';
import Link from 'next/link';
import { Button, CircularProgress, ButtonProps } from '@mui/material';
import { LinkButtonCustomizations } from './customizations';

export interface LinkButtonProps extends Omit<ButtonProps, 'href' | 'variant'> {
  /**
   * The variant of the link button component
   * @default 'standard'
   */
  variant?: 'standard' | 'compact' | 'elevated' | 'minimal';
  /**
   * The URL to navigate to
   */
  href: string;
  /**
   * Whether to prefetch the link
   * @default true
   */
  prefetch?: boolean;
  /**
   * Whether to show loading state on click
   * @default true
   */
  showLoading?: boolean;
  /**
   * Loading text to display
   * @default undefined
   */
  loadingText?: string;
  /**
   * Callback when button is clicked
   */
  onClick?: () => void;
  /**
   * Additional styles for the button
   */
  buttonSx?: ButtonProps['sx'];
}

const defaultProps = {
  variant: 'standard' as const,
  prefetch: true,
  showLoading: true,
};

export const LinkButton: React.FC<LinkButtonProps> = (props) => {
  const {
    variant = defaultProps.variant,
    href,
    prefetch = defaultProps.prefetch,
    showLoading = defaultProps.showLoading,
    loadingText,
    onClick,
    buttonSx,
    children,
    ...buttonProps
  } = props;

  const [loading, setLoading] = useState(false);

  const customizations = LinkButtonCustomizations[variant] || LinkButtonCustomizations.common;

  const handleClick = () => {
    if (showLoading) {
      setLoading(true);
    }
    onClick?.();
  };

  return (
    <Link href={href} passHref prefetch={prefetch}>
      <Button
        onClick={handleClick}
        disabled={loading}
        sx={{
          ...customizations.button,
          ...buttonSx,
        }}
        {...buttonProps}
      >
        {loading ? (
          <>
            <CircularProgress 
              size={customizations.loader.size} 
              sx={customizations.loader.styles}
            />
            {loadingText && (
              <span style={{ marginLeft: 8 }}>{loadingText}</span>
            )}
          </>
        ) : (
          children
        )}
      </Button>
    </Link>
  );
};

LinkButton.defaultProps = defaultProps;

export default LinkButton; 