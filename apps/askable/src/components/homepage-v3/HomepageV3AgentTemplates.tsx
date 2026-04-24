'use client';

import React from 'react';
import { Box, Container, Grid, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import AgentTemplateCard from './AgentTemplateCard';

type AgentTemplatesCms = typeof import('@/cms/askable-homepage-v3').askableHomepageV3AgentTemplates;

export type HomepageV3AgentTemplatesProps = {
  content: AgentTemplatesCms;
};

export default function HomepageV3AgentTemplates({ content }: HomepageV3AgentTemplatesProps) {
  return (
    <Box
      component="section"
      sx={(theme) => ({
        py: { xs: 5, md: 8 },
        bgcolor: theme.palette.mode === 'dark' ? alpha(theme.palette.grey[900], 0.5) : 'grey.100',
        borderTop: `1px solid ${alpha(theme.palette.divider, 0.85)}`,
      })}
    >
      <Container maxWidth="lg">
        <Stack spacing={1} sx={{ mb: { xs: 3, md: 4 }, maxWidth: 720 }}>
          <Typography variant="h2" sx={{ fontWeight: 800, letterSpacing: '-0.02em', fontSize: { xs: '1.65rem', sm: '2rem' } }}>
            {content.title}
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ lineHeight: 1.65 }}>
            {content.subtitle}
          </Typography>
        </Stack>

        <Grid container spacing={3}>
          {content.templates.map((t) => (
            <Grid key={t.id} size={{ xs: 12, md: 4 }}>
              <AgentTemplateCard
                templateId={t.id}
                typeLabel={t.typeLabel}
                featureChips={t.featureChips}
                tryDemoLabel={t.tryDemoLabel}
                toneLabels={content.toneLabels}
              />
            </Grid>
          ))}
        </Grid>
      </Container>
    </Box>
  );
}
