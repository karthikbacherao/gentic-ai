'use client';
import React, { useState } from 'react';
import { Tabs as MuiTabs, Tab, Box, BoxProps } from '@mui/material';
import { TabsCustomizations } from './customizations';

export interface TabItem {
  label: string;
  href?: string;
  value: string | number;
  disabled?: boolean;
  icon?: React.ReactNode;
}

export interface TabsProps {
  /**
   * The variant of the tabs
   * @default 'standard'
   */
  variant?: 'standard' | 'fullWidth' | 'scrollable';
  /**
   * The orientation of the tabs
   * @default 'horizontal'
   */
  orientation?: 'horizontal' | 'vertical';
  /**
   * The color of the tabs
   * @default 'primary'
   */
  color?: 'primary' | 'secondary' | 'inherit';

  /**
   * Whether to show scroll buttons
   * @default false
   */
  scrollButtons?: boolean | 'auto';
  /**
   * Whether to allow text selection
   * @default false
   */
  allowScrollButtonsMobile?: boolean;
  /**
   * The tab items to display
   */
  tabs: TabItem[];
  /**
   * The currently selected tab value
   */
  value?: string | number;
  /**
   * Callback when tab changes
   */
  onChange?: (event: React.SyntheticEvent, newValue: string | number) => void;
  /**
   * Whether to use link navigation
   * @default false
   */
  useLinks?: boolean;
  /**
   * Additional styles for the container
   */
  containerSx?: BoxProps['sx'];
}

const defaultProps = {
  variant: 'standard' as const,
  orientation: 'horizontal' as const,
  color: 'primary' as const,
  size: 'medium' as const,
  scrollButtons: false,
  allowScrollButtonsMobile: false,
  useLinks: false,
};

function samePageLinkNavigation(event: React.MouseEvent) {
  if (
    event.defaultPrevented ||
    (event as any).button !== 0 || // ignore everything but left-click
    (event as any).metaKey ||
    (event as any).ctrlKey ||
    (event as any).altKey ||
    (event as any).shiftKey
  ) {
    return false;
  }
  return true;
}

function LinkTab(props: any) {
  return (
    <Tab
      component="a"
      aria-current={props.selected && 'page'}
      {...props}
    />
  );
}

export const Tabs: React.FC<TabsProps> = (props) => {
  const {
    variant = defaultProps.variant,
    orientation = defaultProps.orientation,
    color = defaultProps.color,
    scrollButtons = defaultProps.scrollButtons,
    allowScrollButtonsMobile = defaultProps.allowScrollButtonsMobile,
    tabs,
    value: externalValue,
    onChange: externalOnChange,
    useLinks = defaultProps.useLinks,
    containerSx,
  } = props;

  const [internalValue, setInternalValue] = useState<string | number>(tabs[0]?.value || 0);
  const value = externalValue !== undefined ? externalValue : internalValue;

  const customizations = TabsCustomizations[variant] || TabsCustomizations.common;

  const handleChange = (event: React.SyntheticEvent, newValue: string | number) => {
    // event.type can be equal to focus with selectionFollowsFocus.
    if (
      event.type !== 'click' ||
      (event.type === 'click' && samePageLinkNavigation(event as React.MouseEvent))
    ) {
      if (externalOnChange) {
        externalOnChange(event, newValue);
      } else {
        setInternalValue(newValue);
      }
    }
  };

  return (
    <Box sx={{ width: '100%', ...customizations.container, ...containerSx }}>
      <MuiTabs
        value={String(value)}
        onChange={handleChange}
        variant={variant}
        orientation={orientation}
        color={color}
        scrollButtons={scrollButtons}
        allowScrollButtonsMobile={allowScrollButtonsMobile}
        aria-label="navigation tabs"
        role="navigation"
        sx={customizations.tabs}
      >
        {tabs.map((tab) => {
          const tabProps = useLinks && tab.href ? {
            component: LinkTab,
            href: tab.href,
          } : {};

          return (
            <Tab
              key={tab.value}
              label={tab.label}
              value={String(tab.value)}
              disabled={tab.disabled}
              icon={tab.icon}
              iconPosition="start"
              {...tabProps}
              sx={customizations.tab}
            />
          );
        })}
      </MuiTabs>
    </Box>
  );
};

Tabs.defaultProps = defaultProps;

export default Tabs; 