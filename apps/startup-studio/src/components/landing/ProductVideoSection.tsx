'use client';

import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { launchOsProductVideo } from '@/cms/launchos-landing';

export function ProductVideoSection() {
  const embedSrc = `https://www.youtube-nocookie.com/embed/${launchOsProductVideo.youtubeVideoId}?rel=0&modestbranding=1&cc_load_policy=0`;

  return (
    <Box
      id={launchOsProductVideo.id}
      component="section"
      sx={{ py: { xs: 5, md: 7 }, bgcolor: 'background.default' }}
    >
      <Container maxWidth="lg">
        <Stack spacing={1.25} alignItems="center" textAlign="center" sx={{ mb: 4 }}>
          <Typography
            variant="overline"
            sx={{ color: 'primary.light', fontWeight: 700, letterSpacing: '0.12em' }}
          >
            {launchOsProductVideo.eyebrow}
          </Typography>
          <Typography
            variant="h2"
            sx={{
              fontSize: { xs: '1.65rem', md: '2.25rem' },
              fontWeight: 700,
              maxWidth: 720,
            }}
          >
            {launchOsProductVideo.title}
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 640 }}>
            {launchOsProductVideo.subtitle}
          </Typography>
        </Stack>

        <Box
          sx={{
            position: 'relative',
            width: '100%',
            maxWidth: 920,
            mx: 'auto',
            aspectRatio: '16 / 9',
            borderRadius: 3,
            overflow: 'hidden',
            border: '1px solid',
            borderColor: 'divider',
            bgcolor: 'background.paper',
            boxShadow: '0 24px 64px rgba(0, 0, 0, 0.45)',
          }}
        >
          <Box
            component="iframe"
            src={embedSrc}
            title={launchOsProductVideo.iframeTitle}
            loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
            sx={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              border: 0,
            }}
          />
        </Box>
      </Container>
    </Box>
  );
}
