'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Container from '@mui/material/Container';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { launchOsIds } from '@/cms/launchos';
import type { LandingCopy } from '@/cms/launchos-landing';
import { techFounderLandingCopy } from '@/cms/launchos-landing';
import { trackEvent } from '@/lib/analytics/client';
import { launchOsColors } from '@/theme';

type Stage = LandingCopy['preview']['stages'][number];

function statusColor(status: string): 'success' | 'warning' | 'default' {
  const normalized = status.toLowerCase();
  if (normalized.includes('complete')) return 'success';
  if (normalized.includes('progress') || normalized.includes('waiting')) return 'warning';
  return 'default';
}

type ProductPreviewProps = {
  copy?: LandingCopy;
};

export function ProductPreview({ copy = techFounderLandingCopy }: ProductPreviewProps) {
  const preview = copy.preview;
  const [activeId, setActiveId] = React.useState<string>(preview.stages[1]?.id ?? preview.stages[0].id);
  const activeStage = preview.stages.find((s) => s.id === activeId) ?? preview.stages[0];

  const handleSelect = (stage: Stage) => {
    setActiveId(stage.id);
    trackEvent('cta_click', 'preview_stage_select', { stageId: stage.id, status: stage.status });
  };

  return (
    <Box
      id={launchOsIds.preview.section}
      component="section"
      sx={{ py: { xs: 8, md: 12 }, px: { xs: 0, md: 2 } }}
    >
      <Container maxWidth="lg">
        <Stack spacing={1.5} sx={{ mb: { xs: 4, md: 5 }, maxWidth: 720 }}>
          <Typography
            variant="overline"
            sx={{ color: '#a5b4fc', letterSpacing: '0.14em', fontWeight: 700 }}
          >
            {preview.eyebrow}
          </Typography>
          <Typography variant="h2" sx={{ fontSize: { xs: '1.8rem', md: '2.4rem' } }}>
            {preview.title}
          </Typography>
          <Typography color="text.secondary" sx={{ fontSize: '1.05rem', lineHeight: 1.6 }}>
            {preview.subtitle}
          </Typography>
        </Stack>

        <Box
          sx={{
            borderRadius: { xs: 2, md: 3 },
            border: '1px solid',
            borderColor: 'divider',
            overflow: 'hidden',
            bgcolor: 'rgba(15, 23, 42, 0.9)',
            boxShadow: '0 30px 80px rgba(2, 6, 23, 0.55)',
            backgroundImage:
              'linear-gradient(180deg, rgba(99,102,241,0.08) 0%, transparent 28%)',
          }}
        >
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              px: 2,
              py: 1.25,
              borderBottom: '1px solid',
              borderColor: 'divider',
              bgcolor: 'rgba(2, 6, 23, 0.55)',
            }}
          >
            <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: '#f87171' }} />
            <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: '#fbbf24' }} />
            <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: '#34d399' }} />
            <Typography variant="caption" color="text.secondary" sx={{ ml: 1.5 }}>
              {preview.windowTitle}
            </Typography>
          </Box>

          <Grid container>
            <Grid size={{ xs: 12, md: 7 }}>
              <Box sx={{ p: { xs: 2, md: 3 } }}>
                <Grid container spacing={1.5}>
                  {preview.stages.map((stage) => {
                    const selected = stage.id === activeId;
                    return (
                      <Grid key={stage.id} size={{ xs: 12, sm: 6 }}>
                        <Box
                          id={launchOsIds.preview.stageCard(stage.id)}
                          role="button"
                          tabIndex={0}
                          onClick={() => handleSelect(stage)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              handleSelect(stage);
                            }
                          }}
                          sx={{
                            height: '100%',
                            p: 2,
                            borderRadius: 2,
                            cursor: 'pointer',
                            border: '1px solid',
                            borderColor: selected ? 'primary.main' : 'divider',
                            bgcolor: selected ? 'rgba(99, 102, 241, 0.14)' : 'rgba(2, 6, 23, 0.35)',
                            transition: 'border-color 180ms ease, background-color 180ms ease, transform 180ms ease',
                            transform: selected ? 'translateY(-2px)' : 'none',
                            boxShadow: selected ? `0 0 24px ${launchOsColors.glow}` : 'none',
                            '&:hover': {
                              borderColor: 'primary.light',
                              transform: 'translateY(-2px)',
                            },
                          }}
                        >
                          <Stack spacing={1}>
                            <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                              <Typography fontWeight={650} sx={{ fontSize: '0.95rem' }}>
                                {stage.title}
                              </Typography>
                              <Chip
                                size="small"
                                label={stage.status}
                                color={statusColor(stage.status)}
                                variant={stage.status === 'Locked' ? 'outlined' : 'filled'}
                                sx={{ height: 22, fontSize: '0.68rem' }}
                              />
                            </Stack>
                            <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.5 }}>
                              {stage.description}
                            </Typography>
                          </Stack>
                        </Box>
                      </Grid>
                    );
                  })}
                </Grid>

                <Box
                  sx={{
                    mt: 2,
                    p: 2,
                    borderRadius: 2,
                    border: '1px dashed',
                    borderColor: 'divider',
                    bgcolor: 'rgba(15, 23, 42, 0.5)',
                  }}
                >
                  <Typography variant="caption" color="primary.light" sx={{ fontWeight: 700 }}>
                    Active phase
                  </Typography>
                  <Typography sx={{ mt: 0.5, fontWeight: 600 }}>{activeStage.title}</Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                    {activeStage.description}
                  </Typography>
                </Box>
              </Box>
            </Grid>

            <Grid size={{ xs: 12, md: 5 }}>
              <Box
                id={launchOsIds.preview.chatPanel}
                sx={{
                  height: '100%',
                  minHeight: 360,
                  borderLeft: { md: '1px solid' },
                  borderTop: { xs: '1px solid', md: 'none' },
                  borderColor: 'divider',
                  bgcolor: 'rgba(2, 6, 23, 0.45)',
                  p: { xs: 2, md: 2.5 },
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 1.5,
                }}
              >
                <Typography fontWeight={650}>{preview.chatTitle}</Typography>
                <Stack spacing={1.25} sx={{ flex: 1 }}>
                  {preview.chatMessages.map((message, index) => {
                    const isAgent = message.role === 'agent';
                    return (
                      <Box
                        key={`${message.role}-${index}`}
                        sx={{
                          alignSelf: isAgent ? 'flex-start' : 'flex-end',
                          maxWidth: '92%',
                          px: 1.5,
                          py: 1.1,
                          borderRadius: 2,
                          bgcolor: isAgent ? 'rgba(99, 102, 241, 0.18)' : 'rgba(148, 163, 184, 0.12)',
                          border: '1px solid',
                          borderColor: isAgent ? 'rgba(129, 140, 248, 0.35)' : 'divider',
                          animation: `fadeRise 500ms ease ${index * 120}ms both`,
                          '@keyframes fadeRise': {
                            from: { opacity: 0, transform: 'translateY(6px)' },
                            to: { opacity: 1, transform: 'translateY(0)' },
                          },
                        }}
                      >
                        <Typography
                          variant="caption"
                          sx={{ display: 'block', mb: 0.35, color: isAgent ? '#c7d2fe' : 'text.secondary' }}
                        >
                          {isAgent ? preview.chatTitle : copy.icp === 'program_head' ? 'Director' : 'Founder'}
                        </Typography>
                        <Typography variant="body2" sx={{ lineHeight: 1.55 }}>
                          {message.text}
                        </Typography>
                      </Box>
                    );
                  })}
                </Stack>
              </Box>
            </Grid>
          </Grid>
        </Box>
      </Container>
    </Box>
  );
}
