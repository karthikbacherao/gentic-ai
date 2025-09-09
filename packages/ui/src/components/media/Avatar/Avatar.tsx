'use client';
import React from 'react';
import { Avatar as MuiAvatar, AvatarProps as MuiAvatarProps, Box, BoxProps } from '@mui/material';
import { AvatarCustomizations } from './customizations';

export interface AvatarProps extends Omit<MuiAvatarProps, 'variant'> {
  /**
   * The variant of the avatar
   * @default 'circular'
   */
  variant?: 'circular' | 'rounded' | 'square';
  /**
   * The size of the avatar
   * @default 'medium'
   */
  size?: 'small' | 'medium' | 'large' | 'xlarge';
  /**
   * Whether the avatar has a border
   * @default false
   */
  bordered?: boolean;
  /**
   * The border color when bordered is true
   */
  borderColor?: string;
  /**
   * Whether to show a status indicator
   * @default false
   */
  showStatus?: boolean;
  /**
   * The status type
   */
  status?: 'online' | 'offline' | 'away' | 'busy';
  /**
   * Custom content to render inside the avatar
   */
  children?: React.ReactNode;
  /**
   * Additional styles for the container
   */
  containerSx?: BoxProps['sx'];
}

const defaultProps = {
  variant: 'circular' as const,
  size: 'medium' as const,
  bordered: false,
  showStatus: false,
  status: 'online' as const,
};

const sizeMap = {
  small: 32,
  medium: 40,
  large: 56,
  xlarge: 80,
};

const statusSizeMap = {
  small: 8,
  medium: 10,
  large: 12,
  xlarge: 16,
};

export const Avatar: React.FC<AvatarProps> = (props) => {
  const {
    variant = defaultProps.variant,
    size = defaultProps.size,
    bordered = defaultProps.bordered,
    borderColor,
    showStatus = defaultProps.showStatus,
    status = defaultProps.status,
    children,
    containerSx,
    sx,
    ...otherProps
  } = props;

  const customizations = AvatarCustomizations[variant] || AvatarCustomizations.common;
  const avatarSize = sizeMap[size];
  const statusSize = statusSizeMap[size];

  return (
    <Box
      sx={{
        position: 'relative',
        display: 'inline-block',
        ...containerSx,
      }}
    >
      <MuiAvatar
        variant={variant}
        sx={{
          width: avatarSize,
          height: avatarSize,
          border: bordered ? `2px solid ${borderColor || customizations.borderColor}` : 'none',
          ...customizations.avatar,
          ...sx,
        }}
        {...otherProps}
      >
        {children}
      </MuiAvatar>
      {showStatus && (
        <Box
          sx={{
            position: 'absolute',
            bottom: 0,
            right: 0,
            width: statusSize,
            height: statusSize,
            borderRadius: '50%',
            backgroundColor: customizations.statusColors[status],
            border: `2px solid ${customizations.statusBorderColor}`,
            ...customizations.status,
          }}
        />
      )}
    </Box>
  );
};

Avatar.defaultProps = defaultProps;

export default Avatar; 