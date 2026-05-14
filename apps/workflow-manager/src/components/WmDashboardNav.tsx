'use client';

import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Toolbar from '@mui/material/Toolbar';
import Link from 'next/link';
import { WORKFLOW_MANAGER_DASHBOARD_NAV_V1 } from '@/cms/workflow-manager-dashboard-nav';

export default function WmDashboardNav() {
  return (
    <AppBar position="static" color="default" elevation={1} sx={{ mb: 2 }}>
      <Toolbar variant="dense" sx={{ gap: 1, flexWrap: 'wrap' }}>
        <Box component="span" sx={{ fontWeight: 600, mr: 1 }}>
          {WORKFLOW_MANAGER_DASHBOARD_NAV_V1.title}
        </Box>
        {WORKFLOW_MANAGER_DASHBOARD_NAV_V1.items.map((it) => (
          <Button key={it.href} component={Link} href={it.href} size="small" color="inherit">
            {it.label}
          </Button>
        ))}
        <Box sx={{ flexGrow: 1 }} />
        <Button component={Link} href="/" size="small" color="inherit">
          Home
        </Button>
      </Toolbar>
    </AppBar>
  );
}
