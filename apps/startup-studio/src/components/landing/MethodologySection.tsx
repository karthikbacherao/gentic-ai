'use client';

import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { launchOsIds, launchOsMethodology } from '@/cms/launchos';

export function MethodologySection() {
  return (
    <Box
      id={launchOsIds.methodology.section}
      component="section"
      sx={{
        py: { xs: 8, md: 10 },
        borderTop: '1px solid',
        borderColor: 'divider',
        // Offset sticky nav so the section title isn't hidden under the header.
        scrollMarginTop: { xs: 80, md: 96 },
      }}
    >
      <Container maxWidth="lg">
        <Stack spacing={1.5} sx={{ mb: { xs: 4, md: 5 }, maxWidth: 720 }}>
          <Typography
            variant="overline"
            sx={{ color: '#a5b4fc', letterSpacing: '0.14em', fontWeight: 700 }}
          >
            {launchOsMethodology.eyebrow}
          </Typography>
          <Typography variant="h2" sx={{ fontSize: { xs: '1.8rem', md: '2.35rem' } }}>
            {launchOsMethodology.title}
          </Typography>
          <Typography color="text.secondary" sx={{ fontSize: '1.05rem', lineHeight: 1.6 }}>
            {launchOsMethodology.subtitle}
          </Typography>
        </Stack>

        <Grid container spacing={2}>
          {launchOsMethodology.pillars.map((pillar) => (
            <Grid key={pillar.title} size={{ xs: 12, md: 4 }}>
              <Box
                sx={{
                  p: 2.5,
                  height: '100%',
                  borderLeft: '2px solid',
                  borderColor: 'primary.main',
                  bgcolor: 'rgba(15, 23, 42, 0.4)',
                }}
              >
                <Typography fontWeight={650} sx={{ mb: 1 }}>
                  {pillar.title}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.6 }}>
                  {pillar.description}
                </Typography>
              </Box>
            </Grid>
          ))}
        </Grid>
      </Container>
    </Box>
  );
}
