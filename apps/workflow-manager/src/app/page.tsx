import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Link from 'next/link';

export default function HomePage() {
  return (
    <Box sx={{ p: 3, maxWidth: 560 }}>
      <Typography variant="h4" gutterBottom>
        Workflow Manager
      </Typography>
      <Typography variant="body1" color="text.secondary" paragraph>
        Phase 1 operator app: register and edit Markdown workflow definitions, and view observability stubs until the
        durable engine (Supabase + Redis) is wired.
      </Typography>
      <Button component={Link} href="/dashboard" variant="contained">
        Open dashboard
      </Button>
    </Box>
  );
}
