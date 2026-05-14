import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Link from 'next/link';

export default function DashboardHomePage() {
  return (
    <Box sx={{ p: 2, maxWidth: 720 }}>
      <Typography variant="h5" gutterBottom>
        Workflow Manager (Phase 1)
      </Typography>
      <Typography variant="body2" color="text.secondary" paragraph>
        Manage Markdown workflow definitions, then wire instances to Supabase + Redis per the platform spec.
      </Typography>
      <Button component={Link} href="/dashboard/workflows" variant="contained" size="small">
        Definitions
      </Button>{' '}
      <Button component={Link} href="/dashboard/instances" variant="outlined" size="small" sx={{ ml: 1 }}>
        Instances
      </Button>{' '}
      <Button component={Link} href="/dashboard/observability" variant="outlined" size="small" sx={{ ml: 1 }}>
        Observability
      </Button>
    </Box>
  );
}
