'use client';
import React, { useState } from 'react';
import { 
  Tabs, 
  Tab, 
  Box, 
  Typography,
  AppBar,
  Toolbar,
  Button,
  BoxProps
} from '@mui/material';
import { useRouter, usePathname } from 'next/navigation';
import { TabsBarCustomizations } from './customizations';

export interface TabsBarTab {
  name: string;
  url: string;
  icon?: React.ComponentType<any>;
  disabled?: boolean;
}

export interface TabsBarButton {
  label: string;
  onClick?: () => void;
  url?: string;
  variant?: 'text' | 'outlined' | 'contained';
  color?: 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning';
  borderColor?: string;
  bgcolor?: string;
  disabled?: boolean;
}

export interface TabsBarProps {
  /**
   * The variant of the tabs bar component
   * @default 'standard'
   */
  variant?: 'standard' | 'compact' | 'elevated' | 'minimal' | 'header';
  /**
   * The title of the tabs bar
   */
  title?: string;
  /**
   * The tabs to display
   */
  tabs: TabsBarTab[];
  /**
   * The buttons to display (for header variant)
   */
  buttons?: TabsBarButton[];
  /**
   * Whether to use navigation
   * @default true
   */
  useNavigation?: boolean;
  /**
   * Whether to show the title
   * @default true
   */
  showTitle?: boolean;
  /**
   * Whether to center the tabs
   * @default false
   */
  centered?: boolean;
  /**
   * Additional styles for the container
   */
  containerSx?: BoxProps['sx'];
}

const defaultProps = {
  variant: 'standard' as const,
  useNavigation: true,
  showTitle: true,
  centered: false,
};

const TabsBarContent: React.FC<{
  tabs: TabsBarTab[];
  selectedTab: number;
  onTabChange: (event: React.SyntheticEvent, newValue: number) => void;
  customizations: any;
  centered: boolean;
}> = ({ tabs, selectedTab, onTabChange, customizations, centered }) => {
  return (
    <Tabs
      value={selectedTab}
      onChange={onTabChange}
      TabIndicatorProps={{ style: { display: 'none' } }}
      sx={{
        ...customizations.tabs,
        display: 'flex',
        justifyContent: centered ? 'center' : 'flex-start',
      }}
    >
      {tabs.map((tab, index) => (
        <Tab
          key={index}
          label={tab.name}
          disabled={tab.disabled}
          icon={tab.icon ? <tab.icon /> : undefined}
          iconPosition="start"
          sx={{
            ...customizations.tab,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        />
      ))}
    </Tabs>
  );
};

const TabsBarHeader: React.FC<{
  title: string;
  buttons: TabsBarButton[];
  customizations: any;
}> = ({ title, buttons, customizations }) => {
  return (
    <AppBar 
      position="sticky" 
      sx={customizations.appBar} 
      elevation={0}
    >
      <Toolbar sx={customizations.toolbar}>
        {/* Left side - Page Title */}
        <Typography variant="h4" sx={customizations.title}>
          {title}
        </Typography>

        {/* Right side - Buttons */}
        <Box sx={customizations.buttonsContainer}>
          {buttons.map((button, index) => (
            <Button
              key={index}
              variant={button.variant || 'outlined'}
              color={button.color || 'primary'}
              disabled={button.disabled}
              sx={{
                ...customizations.button,
                borderColor: button.borderColor,
                backgroundColor: button.bgcolor,
              }}
              onClick={button.onClick}
              href={button.url}
            >
              {button.label}
            </Button>
          ))}
        </Box>
      </Toolbar>
    </AppBar>
  );
};

export const TabsBar: React.FC<TabsBarProps> = (props) => {
  const {
    variant = defaultProps.variant,
    title,
    tabs,
    buttons = [],
    useNavigation = defaultProps.useNavigation,
    showTitle = defaultProps.showTitle,
    centered = defaultProps.centered,
    containerSx,
  } = props;

  const router = useRouter();
  const pathname = usePathname();
  const [selectedTab, setSelectedTab] = useState(
    tabs.findIndex((tab) => tab.url === pathname)
  );

  const customizations = TabsBarCustomizations[variant] || TabsBarCustomizations.common;

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setSelectedTab(newValue);
    if (useNavigation) {
      router.push(tabs[newValue].url);
    }
  };

  // Header variant
  if (variant === 'header') {
    return (
      <TabsBarHeader 
        title={title || ''}
        buttons={buttons}
        customizations={customizations}
      />
    );
  }

  // Standard tabs variant
  return (
    <Box sx={{
      ...customizations.container,
      ...containerSx,
    }}>
      {showTitle && title && (
        <Typography variant="h6" sx={customizations.titleText}>
          {title}
        </Typography>
      )}
      <TabsBarContent
        tabs={tabs}
        selectedTab={selectedTab}
        onTabChange={handleTabChange}
        customizations={customizations}
        centered={centered}
      />
    </Box>
  );
};

TabsBar.defaultProps = defaultProps;

export default TabsBar; 