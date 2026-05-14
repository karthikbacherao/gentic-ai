import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import { getObservabilitySummaryStub } from '@/lib/observability-stub';

export default function ObservabilityPage() {
  const summary = getObservabilitySummaryStub();
  return (
    <Box sx={{ p: 2, maxWidth: 720 }}>
      <Typography variant="h5" gutterBottom>
        Observability
      </Typography>
      <Typography variant="body2" color="text.secondary" paragraph>
        Phase 1 stub. Connect to Supabase instance store and Redis completion queues per the Workflow Manager spec
        (<code>GET /api/observability/summary</code> for JSON consumers).
      </Typography>
      <Paper variant="outlined" sx={{ p: 2 }}>
        <Typography component="pre" variant="body2" sx={{ whiteSpace: 'pre-wrap', m: 0 }}>
          {JSON.stringify(summary, null, 2)}
        </Typography>
      </Paper>
    </Box>
  );
}
