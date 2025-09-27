// @ts-nocheck
import React from 'react';
import { Box, Stack, Typography, Button, Select, MenuItem, InputAdornment, TextField } from '@mui/material';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';

const campaigns = [
  'Customer Support - Inbound',
  'Sales - Outbound',
  'Tech Support',
];
const periods = [
  'Last Hour',
  'Today',
  'Last 7 Days',
  'Custom Range',
];

const BPOHeader: React.FC = () => {
  const [campaign, setCampaign] = React.useState(campaigns[0]);
  const [period, setPeriod] = React.useState(periods[1]);
  const [search, setSearch] = React.useState('');
  const [dateTime, setDateTime] = React.useState('');
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
    const update = () => setDateTime(new Date().toLocaleString());
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems="center" justifyContent="space-between" sx={{ width: '100%' }}>
      <Stack direction="row" spacing={2} alignItems="center">
        <Typography variant="h4" fontWeight={700} sx={{ color: 'primary.main' }}>
         BPO Dashboard
        </Typography>
        {mounted && (
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {dateTime}
          </Typography>
        )}
      </Stack>
      <Stack direction="row" spacing={2} alignItems="center">
        <Select size="small" value={campaign} onChange={e => setCampaign(e.target.value as string)}>
          {campaigns.map((c) => <MenuItem key={c} value={c}>{c}</MenuItem>)}
        </Select>
        <Select size="small" value={period} onChange={e => setPeriod(e.target.value as string)}>
          {periods.map((p) => <MenuItem key={p} value={p}>{p}</MenuItem>)}
        </Select>
        <TextField
          size="small"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search agent, customer, ticket..."
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchRoundedIcon fontSize="small" />
              </InputAdornment>
            ),
          }}
        />
        <Button variant="contained" color="primary">Generate Executive Summary</Button>
        <Button variant="outlined" color="primary">Create New Alert Rule</Button>
        <Button variant="text" color="primary">Access Agent Training</Button>
      </Stack>
    </Stack>
  );
};

export default BPOHeader; 