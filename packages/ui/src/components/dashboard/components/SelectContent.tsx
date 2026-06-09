// @ts-nocheck
"use client";

import * as React from 'react';
import MuiAvatar from '@mui/material/Avatar';
import MuiListItemAvatar from '@mui/material/ListItemAvatar';
import MenuItem from '@mui/material/MenuItem';
import ListItemText from '@mui/material/ListItemText';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListSubheader from '@mui/material/ListSubheader';
import Select, { SelectChangeEvent, selectClasses } from '@mui/material/Select';
import Divider from '@mui/material/Divider';
import { styled } from '@mui/material/styles';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import DevicesRoundedIcon from '@mui/icons-material/DevicesRounded';
import SmartphoneRoundedIcon from '@mui/icons-material/SmartphoneRounded';
import ConstructionRoundedIcon from '@mui/icons-material/ConstructionRounded';

const Avatar = styled(MuiAvatar)(({ theme }) => ({
  width: 28,
  height: 28,
  backgroundColor: (theme.vars || theme).palette.background.paper,
  color: (theme.vars || theme).palette.text.secondary,
  border: `1px solid ${(theme.vars || theme).palette.divider}`,
}));

const ListItemAvatar = styled(MuiListItemAvatar)({
  minWidth: 0,
  marginRight: 12,
});

export type TenantSelectOption = {
  id: string;
  label: string;
  subtitle?: string;
};

export type SelectContentProps = {
  websites?: { id: string; url: string; subtitle?: string }[];
  selectedWebsiteId?: string;
  onSelectWebsite?: (id: string) => void;
  onAddWebsite?: () => void;
  tenants?: TenantSelectOption[];
  selectedTenantId?: string;
  onSelectTenant?: (id: string) => void;
};

export default function SelectContent({
  websites = [],
  selectedWebsiteId,
  onSelectWebsite,
  onAddWebsite,
  tenants = [],
  selectedTenantId,
  onSelectTenant,
}: SelectContentProps) {
  const tenantMode = tenants.length > 0;

  const [company, setCompany] = React.useState('');

  React.useEffect(() => {
    if (tenantMode && selectedTenantId) {
      setCompany(selectedTenantId);
    }
  }, [tenantMode, selectedTenantId]);

  const handleChange = (event: SelectChangeEvent) => {
    const value = event.target.value as string;
    if (value === '__add__') {
      onAddWebsite?.();
      return;
    }
    setCompany(value);
    if (tenantMode) {
      onSelectTenant?.(value);
    } else {
      onSelectWebsite?.(value);
    }
  };

  if (tenantMode) {
    return (
      <Select
        labelId="tenant-select"
        id="tenant-simple-select"
        value={company || selectedTenantId || ''}
        onChange={handleChange}
        displayEmpty
        inputProps={{ 'aria-label': 'Select tenant' }}
        fullWidth
        sx={{
          maxHeight: 56,
          width: 215,
          '&.MuiList-root': { p: '8px' },
          [`& .${selectClasses.select}`]: {
            display: 'flex',
            alignItems: 'center',
            gap: '2px',
            pl: 1,
          },
        }}
      >
        <ListSubheader sx={{ pt: 0 }}>Tenants</ListSubheader>
        {tenants.map((tenant) => (
          <MenuItem key={tenant.id} value={tenant.id}>
            <ListItemAvatar>
              <Avatar alt={tenant.label}>
                <DevicesRoundedIcon sx={{ fontSize: '1rem' }} />
              </Avatar>
            </ListItemAvatar>
            <ListItemText primary={tenant.label} secondary={tenant.subtitle ?? 'Workspace'} />
          </MenuItem>
        ))}
      </Select>
    );
  }

  if (websites.length > 0) {
    return (
      <Select
        labelId="website-select"
        id="website-simple-select"
        value={selectedWebsiteId || company}
        onChange={handleChange}
        displayEmpty
        inputProps={{ 'aria-label': 'Select website' }}
        fullWidth
        sx={{
          maxHeight: 56,
          width: 215,
          [`& .${selectClasses.select}`]: {
            display: 'flex',
            alignItems: 'center',
            gap: '2px',
            pl: 1,
          },
        }}
      >
        <ListSubheader sx={{ pt: 0 }}>Websites</ListSubheader>
        {websites.map((site) => (
          <MenuItem key={site.id} value={site.id}>
            <ListItemAvatar>
              <Avatar alt={site.url}>
                <DevicesRoundedIcon sx={{ fontSize: '1rem' }} />
              </Avatar>
            </ListItemAvatar>
            <ListItemText primary={site.url} secondary={site.subtitle ?? 'Website'} />
          </MenuItem>
        ))}
        {onAddWebsite && <Divider sx={{ mx: -1 }} />}
        {onAddWebsite && (
          <MenuItem value="__add__">
            <ListItemIcon>
              <AddRoundedIcon />
            </ListItemIcon>
            <ListItemText primary="Add website" />
          </MenuItem>
        )}
      </Select>
    );
  }

  const handleLegacyChange = (event: SelectChangeEvent) => {
    setCompany(event.target.value as string);
  };

  return (
    <Select
      labelId="company-select"
      id="company-simple-select"
      value={company}
      onChange={handleLegacyChange}
      displayEmpty
      inputProps={{ 'aria-label': 'Select company' }}
      fullWidth
      sx={{
        maxHeight: 56,
        width: 215,
        '&.MuiList-root': {
          p: '8px',
        },
        [`& .${selectClasses.select}`]: {
          display: 'flex',
          alignItems: 'center',
          gap: '2px',
          pl: 1,
        },
      }}
    >
      <ListSubheader sx={{ pt: 0 }}>Production</ListSubheader>
      <MenuItem value="">
        <ListItemAvatar>
          <Avatar alt="Sitemark web">
            <DevicesRoundedIcon sx={{ fontSize: '1rem' }} />
          </Avatar>
        </ListItemAvatar>
        <ListItemText primary="Sitemark-web" secondary="Web app" />
      </MenuItem>
      <MenuItem value={10}>
        <ListItemAvatar>
          <Avatar alt="Sitemark App">
            <SmartphoneRoundedIcon sx={{ fontSize: '1rem' }} />
          </Avatar>
        </ListItemAvatar>
        <ListItemText primary="Sitemark-app" secondary="Mobile application" />
      </MenuItem>
      <MenuItem value={20}>
        <ListItemAvatar>
          <Avatar alt="Sitemark Store">
            <DevicesRoundedIcon sx={{ fontSize: '1rem' }} />
          </Avatar>
        </ListItemAvatar>
        <ListItemText primary="Sitemark-Store" secondary="Web app" />
      </MenuItem>
      <ListSubheader>Development</ListSubheader>
      <MenuItem value={30}>
        <ListItemAvatar>
          <Avatar alt="Sitemark Store">
            <ConstructionRoundedIcon sx={{ fontSize: '1rem' }} />
          </Avatar>
        </ListItemAvatar>
        <ListItemText primary="Sitemark-Admin" secondary="Web app" />
      </MenuItem>
      <Divider sx={{ mx: -1 }} />
      <MenuItem value={40}>
        <ListItemIcon>
          <AddRoundedIcon />
        </ListItemIcon>
        <ListItemText primary="Add product" secondary="Web app" />
      </MenuItem>
    </Select>
  );
}
