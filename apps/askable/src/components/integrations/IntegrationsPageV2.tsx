'use client';

import React from 'react';
import { Avatar, Box, Card, CardContent, Chip, Container, Stack, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import MegaMenuNavbar from '@/components/homepage-v2/MegaMenuNavbar';
import HomepageV3Footer from '@/components/homepage-v3/HomepageV3Footer';
import { askableHomepageV3Footer, askableHomepageV3Nav } from '@/cms/askable-homepage-v3';
import { askableIntegrationsV2Content } from '@/cms/askable-integrations-v2';

type IndustryId = (typeof askableIntegrationsV2Content.industries)[number]['id'];

export default function IntegrationsPageV2() {
  const [industry, setIndustry] = React.useState<IndustryId>(askableIntegrationsV2Content.industries[0].id);

  return (
    <Box
      sx={{
        backgroundColor: '#eef1ff',
        backgroundImage: `
          radial-gradient(circle at 12% 14%, rgba(102, 126, 234, 0.2) 0%, transparent 34%),
          radial-gradient(circle at 88% 24%, rgba(118, 75, 162, 0.16) 0%, transparent 36%),
          radial-gradient(circle at 52% 88%, rgba(102, 126, 234, 0.14) 0%, transparent 34%),
          linear-gradient(180deg, #eef1ff 0%, #e2e8ff 52%, #eef1ff 100%)
        `,
      }}
    >
      <Box sx={{ position: 'sticky', top: 0, zIndex: 50 }}>
        <MegaMenuNavbar />
      </Box>

      <Box sx={{ minHeight: '100vh', py: { xs: 7, md: 9 }, display: 'flex', alignItems: 'center' }}>
        <Container maxWidth="lg">
          <Stack spacing={3}>
            <Stack spacing={1.1}>
              <Typography variant="overline" sx={{ color: '#475569', letterSpacing: 1.2, fontWeight: 700 }}>
                Integrations
              </Typography>
              <Typography variant="h2" sx={{ fontWeight: 850, color: '#0f172a', lineHeight: 1.1, fontSize: { xs: '2rem', md: '2.7rem' } }}>
                {askableIntegrationsV2Content.title}
              </Typography>
              <Typography sx={{ color: '#475569', maxWidth: 900 }}>{askableIntegrationsV2Content.subtitle}</Typography>
            </Stack>

            <Stack direction={{ xs: 'column', md: 'row' }} spacing={1} alignItems={{ md: 'center' }}>
              <Typography sx={{ color: '#334155', fontWeight: 700, fontSize: 13.5 }}>Industry:</Typography>
              <ToggleButtonGroup
                exclusive
                value={industry}
                onChange={(_, value) => value && setIndustry(value)}
                size="small"
                sx={{
                  '& .MuiToggleButton-root': {
                    textTransform: 'none',
                    fontWeight: 700,
                  },
                }}
              >
                {askableIntegrationsV2Content.industries.map((item) => (
                  <ToggleButton key={item.id} value={item.id}>
                    {item.label}
                  </ToggleButton>
                ))}
              </ToggleButtonGroup>
            </Stack>

            <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
              <Chip
                label={`Industry context: ${askableIntegrationsV2Content.industries.find((i) => i.id === industry)?.label}`}
                sx={{ fontWeight: 700 }}
              />
              <Chip label="More integrations coming soon" variant="outlined" />
            </Stack>

            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' },
                gap: 2,
              }}
            >
              {askableIntegrationsV2Content.categories.map((category) => (
                <Card key={category.id} sx={{ borderRadius: 3, border: '1px solid #e2e8f0', boxShadow: 'none' }}>
                  <CardContent sx={{ p: { xs: 2.2, md: 2.6 } }}>
                    <Stack spacing={1.2}>
                      <Typography variant="h5" sx={{ fontWeight: 800, color: '#0f172a' }}>
                        {category.title}
                      </Typography>
                      <Typography sx={{ color: '#475569', fontSize: 14.5 }}>{category.description}</Typography>
                      <Box
                        sx={{
                          pt: 0.6,
                          display: 'grid',
                          gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' },
                          gap: 1,
                        }}
                      >
                        {category.integrations.map((integration) => (
                          <Box
                            key={integration.name}
                            sx={{
                              border: `1px solid ${alpha('#cbd5e1', 0.9)}`,
                              borderRadius: 2,
                              bgcolor: alpha('#ffffff', 0.95),
                              px: 1.1,
                              py: 1,
                              minHeight: 64,
                              display: 'flex',
                              alignItems: 'center',
                              gap: 1,
                            }}
                          >
                            <Avatar
                              variant="rounded"
                              src={integration.logoUrl}
                              sx={{
                                width: 32,
                                height: 32,
                                bgcolor: '#ffffff',
                                color: '#4338ca',
                                fontSize: 11.5,
                                fontWeight: 800,
                                border: `1px solid ${alpha('#cbd5e1', 0.85)}`,
                              }}
                            >
                              {integration.name
                                .split(' ')
                                .map((part) => part[0])
                                .join('')
                                .slice(0, 2)
                                .toUpperCase()}
                            </Avatar>
                            <Typography sx={{ fontWeight: 700, color: '#1e293b', fontSize: 13.5 }}>
                              {integration.name}
                            </Typography>
                          </Box>
                        ))}
                      </Box>
                    </Stack>
                  </CardContent>
                </Card>
              ))}
            </Box>
          </Stack>
        </Container>
      </Box>

      <HomepageV3Footer
        columns={askableHomepageV3Nav.megaMenu}
        brandLabel={askableHomepageV3Nav.brandLabel}
        brandSubscript={askableHomepageV3Nav.brandSubscript}
        links={askableHomepageV3Footer}
      />
    </Box>
  );
}

