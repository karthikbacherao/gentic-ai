'use client';

import React from 'react';
import { Box, Chip, Container, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import ArticleOutlinedIcon from '@mui/icons-material/ArticleOutlined';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import HubOutlinedIcon from '@mui/icons-material/HubOutlined';
import LinkOutlinedIcon from '@mui/icons-material/LinkOutlined';

type DeploymentCms = typeof import('@/cms/askable-homepage-v3').askableHomepageV3Deployment;

export type HomepageV3DeploymentProcessProps = {
  content: DeploymentCms;
};

export default function HomepageV3DeploymentProcess({ content }: HomepageV3DeploymentProcessProps) {
  const navy = '#0f172a';

  return (
    <Box
      component="section"
      sx={{
        minHeight: '100vh',
        py: { xs: 6, md: 8 },
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        bgcolor: alpha(navy, 0.03),
        backgroundImage: `linear-gradient(${alpha(navy, 0.06)} 1px, transparent 1px), linear-gradient(90deg, ${alpha(
          navy,
          0.06,
        )} 1px, transparent 1px)`,
        backgroundSize: '24px 24px',
      }}
    >
      <Container maxWidth="lg">
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2} sx={{ mb: 3 }}>
          <Stack spacing={1} sx={{ maxWidth: 760 }}>
            <Typography variant="h2" sx={{ fontWeight: 800, letterSpacing: '-0.02em', color: navy, fontSize: { xs: '1.65rem', sm: '2rem' } }}>
              {content.title}
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ lineHeight: 1.65 }}>
              {content.subtitle}
            </Typography>
          </Stack>
          <Chip
            label={content.setupBadge}
            color="primary"
            sx={{
              fontWeight: 900,
              display: { xs: 'none', sm: 'inline-flex' },
              px: 1,
              py: 2,
              height: 'auto',
              fontSize: '0.8rem',
              boxShadow: (theme) => `0 0 0 1px ${alpha(theme.palette.primary.main, 0.25)}`,
            }}
          />
        </Stack>
        <Chip
          label={content.setupBadge}
          color="primary"
          sx={{
            fontWeight: 900,
            display: { xs: 'inline-flex', sm: 'none' },
            mb: 2,
            height: 'auto',
            py: 1.5,
          }}
        />

        <Stack direction={{ xs: 'column', md: 'row' }} spacing={3}>
          {/* Step 1 */}
          <Box
            sx={{
              flex: 1,
              p: 2.5,
              borderRadius: 2,
              border: `1px solid ${alpha(navy, 0.12)}`,
              bgcolor: 'background.paper',
              minHeight: 220,
            }}
          >
            <Typography variant="overline" sx={{ fontWeight: 900, color: 'primary.main', letterSpacing: 0.14 }}>
              Step 1
            </Typography>
            <Typography variant="h6" sx={{ fontWeight: 800, color: navy, mt: 0.5 }}>
              {content.steps[0].title}
            </Typography>
            <Typography variant="body2" sx={{ mt: 1, fontFamily: 'ui-monospace, monospace', color: 'text.secondary', lineHeight: 1.55 }}>
              {content.steps[0].description}
            </Typography>
            <Stack direction="row" flexWrap="wrap" gap={0.75} sx={{ mt: 2.25 }}>
              {['PDF & DOCX', 'Website URLs', 'FAQs', 'Policy Docs', 'Knowledge Base'].map((badge) => (
                <Chip
                  key={badge}
                  size="small"
                  label={badge}
                  variant="outlined"
                  sx={{ fontFamily: 'ui-monospace, monospace', fontSize: '0.68rem' }}
                />
              ))}
            </Stack>
          </Box>

          {/* Step 2 */}
          <Box
            sx={{
              flex: 1,
              p: 2.5,
              borderRadius: 2,
              border: `1px solid ${alpha(navy, 0.12)}`,
              bgcolor: 'background.paper',
              minHeight: 220,
            }}
          >
            <Typography variant="overline" sx={{ fontWeight: 900, color: 'primary.main', letterSpacing: 0.14 }}>
              Step 2
            </Typography>
            <Typography variant="h6" sx={{ fontWeight: 800, color: navy, mt: 0.5 }}>
              {content.steps[1].title}
            </Typography>
            <Typography variant="body2" sx={{ mt: 1, fontFamily: 'ui-monospace, monospace', color: 'text.secondary', lineHeight: 1.55 }}>
              {content.steps[1].description}
            </Typography>
            <Stack direction="row" flexWrap="wrap" gap={0.75} sx={{ mt: 2 }}>
              {['Tone: Friendly', 'Languages: EN + ES', 'Handoff: Slack + email'].map((t) => (
                <Chip key={t} size="small" label={t} variant="outlined" sx={{ fontFamily: 'ui-monospace, monospace', fontSize: '0.68rem' }} />
              ))}
            </Stack>
          </Box>

          {/* Step 3 */}
          <Box
            sx={{
              flex: 1,
              p: 2.5,
              borderRadius: 2,
              border: `1px solid ${alpha(navy, 0.12)}`,
              bgcolor: 'background.paper',
              minHeight: 220,
            }}
          >
            <Typography variant="overline" sx={{ fontWeight: 900, color: 'primary.main', letterSpacing: 0.14 }}>
              Step 3
            </Typography>
            <Typography variant="h6" sx={{ fontWeight: 800, color: navy, mt: 0.5 }}>
              {content.steps[2].title}
            </Typography>
            <Typography variant="body2" sx={{ mt: 1, fontFamily: 'ui-monospace, monospace', color: 'text.secondary', lineHeight: 1.55 }}>
              {content.steps[2].description}
            </Typography>
            <Box
              component="pre"
              sx={{
                mt: 2,
                p: 1.5,
                borderRadius: 1,
                bgcolor: alpha(navy, 0.06),
                fontSize: '0.7rem',
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                overflowX: 'auto',
                color: navy,
                border: `1px dashed ${alpha(navy, 0.2)}`,
              }}
            >
              {content.scriptSnippet}
            </Box>
            <Stack direction="row" spacing={1} sx={{ mt: 1.5 }} flexWrap="wrap" useFlexGap>
              {['HubSpot', 'Salesforce'].map((crm) => (
                <Chip
                  key={crm}
                  label={crm}
                  size="small"
                  sx={{ fontWeight: 800, bgcolor: alpha('#ff7a59', 0.12), border: `1px solid ${alpha('#ff7a59', 0.35)}` }}
                />
              ))}
            </Stack>
          </Box>
        </Stack>
      </Container>
    </Box>
  );
}
