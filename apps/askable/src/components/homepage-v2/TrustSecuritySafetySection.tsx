'use client';

import React from 'react';
import { Box, Button, Card, CardContent, Container, Stack, Typography } from '@mui/material';
import SecurityRoundedIcon from '@mui/icons-material/SecurityRounded';
import GppGoodRoundedIcon from '@mui/icons-material/GppGoodRounded';
import PrivacyTipRoundedIcon from '@mui/icons-material/PrivacyTipRounded';
import { askableHomepageV2Links } from '@/cms/askable-homepage-v2';

const TRUST_ICONS = [SecurityRoundedIcon, GppGoodRoundedIcon, PrivacyTipRoundedIcon] as const;

export default function TrustSecuritySafetySection() {
  const content = askableHomepageV2Links.trust;

  return (
    <Box sx={{ py: { xs: 6, md: 8 }, background: '#f8fafc' }}>
      <Container maxWidth="lg">
        <Stack spacing={2}>
          <Typography variant="overline" sx={{ color: '#475569', letterSpacing: 1.2, fontWeight: 700 }}>
            Askable by Gentic AI
          </Typography>
          <Typography variant="h3" sx={{ fontWeight: 800, color: '#0f172a', lineHeight: 1.15, maxWidth: 980 }}>
            {content.title}
          </Typography>
          <Typography sx={{ color: '#475569', maxWidth: 980 }}>{content.subtitle}</Typography>
        </Stack>

        <Box
          sx={{
            mt: 3,
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 1fr))' },
            gap: 2,
          }}
        >
          {content.priorities.map((item, idx) => {
            const Icon = TRUST_ICONS[idx] ?? SecurityRoundedIcon;
            return (
              <Card key={item.label} sx={{ borderRadius: 3, border: '1px solid #e2e8f0', boxShadow: 'none' }}>
                <CardContent sx={{ p: { xs: 2.2, md: 2.5 } }}>
                  <Stack spacing={1.1}>
                    <Stack direction="row" spacing={0.8} alignItems="center">
                      <Icon sx={{ color: '#4338ca', fontSize: 20 }} />
                      <Typography sx={{ color: '#0f172a', fontWeight: 800 }}>{item.label}</Typography>
                    </Stack>
                    <Typography sx={{ color: '#475569' }}>{item.description}</Typography>
                  </Stack>
                </CardContent>
              </Card>
            );
          })}
        </Box>

        <Button href={content.ctaHref} variant="contained" sx={{ mt: 3, textTransform: 'none', fontWeight: 700 }}>
          {content.ctaLabel}
        </Button>

        <Stack spacing={1.1} sx={{ mt: 2.4 }}>
          <Typography sx={{ color: '#334155', fontSize: 13.5, fontWeight: 700 }}>
            Explore solution depth and platform updates
          </Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} useFlexGap flexWrap="wrap">
            <Button
              href={askableHomepageV2Links.navbar.resources.multiAgentWorkflows}
              variant="outlined"
              sx={{ textTransform: 'none', fontWeight: 700, width: { xs: '100%', sm: 'fit-content' } }}
            >
              Multi-Agent Workflows
            </Button>
            <Button
              href={askableHomepageV2Links.navbar.resources.documentChampion}
              variant="outlined"
              sx={{ textTransform: 'none', fontWeight: 700, width: { xs: '100%', sm: 'fit-content' } }}
            >
              PDF to Voice AI Agent
            </Button>
            <Button
              href={askableHomepageV2Links.navbar.resources.changelog}
              variant="text"
              sx={{ textTransform: 'none', fontWeight: 700, width: { xs: '100%', sm: 'fit-content' } }}
            >
              Product Changelog
            </Button>
          </Stack>
        </Stack>
      </Container>
    </Box>
  );
}
