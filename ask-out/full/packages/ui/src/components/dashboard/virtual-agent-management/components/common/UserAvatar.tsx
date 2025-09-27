// @ts-nocheck
import React from 'react';
import { Avatar, AvatarProps } from '@mui/material';

interface UserAvatarProps extends Omit<AvatarProps, 'children'> {
  name?: string;
  image?: string;
  size?: 'small' | 'medium' | 'large';
  spacing?: 'compact' | 'dense' | 'standard';
}

const UserAvatar: React.FC<UserAvatarProps> = ({
  name,
  image,
  size = 'medium',
  spacing = 'standard',
  ...avatarProps
}) => {
  const getSizeValue = () => {
    switch (size) {
      case 'small':
        return spacing === 'compact' ? 24 : spacing === 'dense' ? 28 : 32;
      case 'large':
        return spacing === 'compact' ? 48 : spacing === 'dense' ? 56 : 64;
      case 'medium':
      default:
        return spacing === 'compact' ? 36 : spacing === 'dense' ? 40 : 44;
    }
  };

  const getInitials = (fullName: string) => {
    return fullName
      .split(' ')
      .map(name => name.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const sizeValue = getSizeValue();

  return (
    <Avatar
      src={image}
      alt={name}
      sx={{
        width: sizeValue,
        height: sizeValue,
        fontSize: sizeValue * 0.4,
        fontWeight: 600,
        ...avatarProps.sx,
      }}
      {...avatarProps}
    >
      {!image && name ? getInitials(name) : null}
    </Avatar>
  );
};

export default UserAvatar; 