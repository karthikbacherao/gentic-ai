import Link from 'next/link';
import { redirect } from 'next/navigation';
import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { armIdFromPath, loadExperimentBrief } from '@/lib/config';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  const brief = loadExperimentBrief();

  if (brief.arms.length === 1) {
    const arm = brief.arms[0];
    const armId = armIdFromPath(arm.path);
    redirect(`/e/${encodeURIComponent(armId)}`);
  }

  return (
    <Box component="main" sx={{ py: 8, bgcolor: 'background.default', minHeight: '100vh' }}>
      <Container maxWidth="md">
        <Stack spacing={3}>
          <Typography variant="h1" sx={{ fontSize: { xs: '2rem', md: '2.5rem' } }}>
            {brief.title}
          </Typography>
          <Typography color="text.secondary">
            Select an experiment arm (path + UTM isolation).
          </Typography>
          <Stack component="nav" aria-label="Experiment arms" spacing={1.5}>
            {brief.arms.map((arm) => {
              const armId = armIdFromPath(arm.path);
              return (
                <Box
                  key={arm.path}
                  component={Link}
                  href={`/e/${encodeURIComponent(armId)}`}
                  sx={{
                    textDecoration: 'none',
                    color: 'inherit',
                    p: 2.5,
                    borderRadius: 1,
                    border: '1px solid',
                    borderColor: 'divider',
                    bgcolor: 'background.paper',
                    transition: 'border-color 120ms ease',
                    '&:hover': { borderColor: '#D1D5DB' },
                  }}
                >
                  <Typography fontWeight={700}>{arm.copy?.hero || arm.path}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {arm.path} · utm_campaign={arm.utmCampaign}
                  </Typography>
                </Box>
              );
            })}
          </Stack>
        </Stack>
      </Container>
    </Box>
  );
}
