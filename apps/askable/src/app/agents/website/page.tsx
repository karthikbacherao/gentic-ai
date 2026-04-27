import React from 'react';
import { Box, Button, Card, CardContent, Container, Stack, Typography } from '@mui/material';
import MegaMenuNavbar from '@/components/homepage-v2/MegaMenuNavbar';
import HomepageV3Footer from '@/components/homepage-v3/HomepageV3Footer';
import { askableHomepageV3Footer, askableHomepageV3Nav } from '@/cms/askable-homepage-v3';

const WEBSITE_AGENT_CARDS = [
  {
    title: 'Sales Qualifier',
    description: 'Qualify high-intent visitors and route opportunities to your team in real time.',
    href: '/agent/askable-sales?auto-start=true',
  },
  {
    title: 'Support Concierge',
    description: 'Deflect repetitive support tickets and escalate complex issues with full context.',
    href: '/agent/askable-customer-support?auto-start=true',
  },
  {
    title: 'Onboarding Guide',
    description: 'Guide new users with setup help, workflow prompts, and contextual walkthroughs.',
    href: '/agent/askable-onboarding?auto-start=true',
  },
];

export default function WebsiteAgentsPage() {
  return (
    <Box sx={{ bgcolor: '#ffffff' }}>
      <Box sx={{ position: 'sticky', top: 0, zIndex: 50 }}>
        <MegaMenuNavbar />
      </Box>

      <Box sx={{ py: { xs: 7, md: 9 }, background: 'linear-gradient(180deg, #ffffff 0%, #ede9fe 100%)' }}>
        <Container maxWidth="lg">
          <Stack spacing={2}>
            <Typography variant="overline" sx={{ color: '#4c1d95', fontWeight: 700, letterSpacing: 1.2 }}>
              Website Agents
            </Typography>
            <Typography variant="h2" sx={{ fontWeight: 850, color: '#1e1b4b', lineHeight: 1.1 }}>
              Website voice agents that convert, guide, and support
            </Typography>
            <Typography sx={{ color: '#4b5563', maxWidth: 920 }}>
              Launch embedded AI agents for your website to engage visitors, answer instantly, and trigger next-best
              actions without adding operational overhead.
            </Typography>
          </Stack>
        </Container>
      </Box>

      <Box sx={{ py: { xs: 6, md: 8 }, bgcolor: '#f8fafc' }}>
        <Container maxWidth="lg">
          <Stack spacing={2}>
            <Typography variant="h4" sx={{ fontWeight: 800, color: '#0f172a' }}>
              Common website use cases
            </Typography>
            <Typography sx={{ color: '#475569', maxWidth: 860 }}>
              Use Askable website agents for sales qualification, instant support, product discovery, onboarding, and
              conversion-focused call-to-actions across high-intent pages.
            </Typography>
          </Stack>
        </Container>
      </Box>

      <Box sx={{ py: { xs: 6, md: 8 }, bgcolor: '#ffffff' }}>
        <Container maxWidth="lg">
          <Stack spacing={2.5}>
            <Typography variant="h4" sx={{ fontWeight: 800, color: '#0f172a' }}>
              Speak with website agent demos
            </Typography>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 1fr))' }, gap: 2 }}>
              {WEBSITE_AGENT_CARDS.map((agent) => (
                <Card key={agent.title} sx={{ borderRadius: 3, border: '1px solid #e2e8f0', boxShadow: 'none' }}>
                  <CardContent sx={{ p: 2.5 }}>
                    <Stack spacing={1.2}>
                      <Typography sx={{ fontWeight: 800, color: '#0f172a' }}>{agent.title}</Typography>
                      <Typography sx={{ color: '#475569', minHeight: 66 }}>{agent.description}</Typography>
                      <Button href={agent.href} variant="contained" sx={{ textTransform: 'none', width: 'fit-content' }}>
                        Click to speak
                      </Button>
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
