'use client';
import React from 'react';
import { Box, Chip, BoxProps } from '@mui/material';
import { ChipArrayCustomizations } from './customizations';

export interface ChipItem {
  title: string;
  icon?: React.ReactNode;
  backgroundColor?: string;
  borderColor?: string;
  textColor?: string;
  id?: string | number;
}

export interface ChipArrayProps {
  /**
   * The variant of the chip array
   * @default 'standard'
   */
  variant?: 'outlined' | 'filled' | 'elevated';
  /**
   * The size of the chips
   * @default 'small'
   */
  size?: 'small' | 'medium';
  /**
   * The color of the chips
   * @default 'default'
   */
  color?: 'default' | 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning';
  /**
   * Whether to show delete buttons
   * @default false
   */
  deletable?: boolean;
  /**
   * Whether to show clickable chips
   * @default false
   */
  clickable?: boolean;
  /**
   * The chip items to display
   */
  items: ChipItem[];
  /**
   * Callback when a chip is deleted
   */
  onDelete?: (item: ChipItem) => void;
  /**
   * Callback when a chip is clicked
   */
  onClick?: (item: ChipItem) => void;
  /**
   * Whether to wrap chips to new lines
   * @default true
   */
  wrap?: boolean;
  /**
   * Spacing between chips
   * @default '8px'
   */
  spacing?: string;
  /**
   * Additional styles for the container
   */
  containerSx?: BoxProps['sx'];
}

const defaultProps = {
  variant: 'filled' as const,
  size: 'small' as const,
  color: 'default' as const,
  deletable: false,
  clickable: false,
  wrap: true,
  spacing: '8px',
};

export const ChipArray: React.FC<ChipArrayProps> = (props) => {
  const {
    variant = defaultProps.variant,
    size = defaultProps.size,
    color = defaultProps.color,
    deletable = defaultProps.deletable,
    clickable = defaultProps.clickable,
    items,
    onDelete,
    onClick,
    wrap = defaultProps.wrap,
    spacing = defaultProps.spacing,
    containerSx,
  } = props;

  const customizations = ChipArrayCustomizations[variant] || ChipArrayCustomizations.common;

  const handleDelete = (item: ChipItem) => {
    onDelete?.(item);
  };

  const handleClick = (item: ChipItem) => {
    onClick?.(item);
  };

  return (
    <Box
      sx={{
        display: 'flex',
        flexWrap: wrap ? 'wrap' : 'nowrap',
        gap: spacing,
        ...customizations.container,
        ...containerSx,
      }}
    >
      {items.map((item, index) => (
        <Chip
          key={item.id || index}
          size={size}
          label={item.title}
          {...(item.icon && { icon: item.icon })}
          color={color}
          variant={variant === 'elevated' ? 'filled' : variant}
          onDelete={deletable ? () => handleDelete(item) : undefined}
          onClick={clickable ? () => handleClick(item) : undefined}
          clickable={clickable}
          sx={{
            backgroundColor: item.backgroundColor || customizations.chip.backgroundColor,
            borderColor: item.borderColor || customizations.chip.borderColor,
            border: item.borderColor ? `1px solid ${item.borderColor}` : customizations.chip.border,
            color: item.textColor || customizations.chip.color,
            textTransform: 'none',
            padding: 0,
            margin: 0,
            ...customizations.chip,
            ...(variant === 'elevated' && {
              boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
            }),
          }}
        />
      ))}
    </Box>
  );
};

ChipArray.defaultProps = defaultProps;

export default ChipArray; 