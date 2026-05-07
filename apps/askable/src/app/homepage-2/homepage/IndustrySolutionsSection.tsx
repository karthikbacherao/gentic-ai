'use client';

import React from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  Tab,
  Stack,
  Tabs,
  Typography,
} from '@mui/material';
import ArrowOutwardRoundedIcon from '@mui/icons-material/ArrowOutwardRounded';
import QueryStatsRoundedIcon from '@mui/icons-material/QueryStatsRounded';
import GavelRoundedIcon from '@mui/icons-material/GavelRounded';
import LocalShippingRoundedIcon from '@mui/icons-material/LocalShippingRounded';
import CalendarMonthRoundedIcon from '@mui/icons-material/CalendarMonthRounded';
import LanguageRoundedIcon from '@mui/icons-material/LanguageRounded';
import SupportAgentRoundedIcon from '@mui/icons-material/SupportAgentRounded';
import AutoGraphRoundedIcon from '@mui/icons-material/AutoGraphRounded';

type IndustryFeature = {
  title: string;
  description: string;
  icon: React.ReactNode;
};

type IndustrySolution = {
  key: string;
  /** When set, overrides `/industries/${key}` for the Explore CTA */
  exploreHref?: string;
  label: string;
  headline: string;
  details: string;
  callouts: string[];
  features: IndustryFeature[];
};

const INDUSTRY_SOLUTIONS: IndustrySolution[] = [
  {
    key: 'ecommerce',
    label: 'E-commerce',
    headline: 'Turn browsing intent into completed checkouts',
    details:
      'Askable acts as a shopping assistant that answers product, policy, and delivery questions instantly on website and phone. It reduces checkout drop-offs and improves buyer confidence across high-intent journeys.',
    callouts: ['Product Q&A at point-of-purchase', 'Order + delivery status automation', 'Cart rescue with proactive outreach'],
    features: [
      {
        title: 'Conversion Guidance',
        description:
          'Guide visitors through product discovery, side-by-side comparisons, and checkout confidence with context-aware prompts that reduce indecision at high-intent moments.',
        icon: <QueryStatsRoundedIcon fontSize="small" />,
      },
      {
        title: 'Post-purchase Support',
        description:
          'Resolve tracking, returns, exchanges, and policy questions instantly across website and telephony so buyers get fast answers without waiting for a support queue.',
        icon: <LocalShippingRoundedIcon fontSize="small" />,
      },
      {
        title: 'Revenue Recovery',
        description:
          'Detect hesitation signals in conversation and trigger personalized reminders or outbound follow-ups that recover abandoned carts and stalled checkouts.',
        icon: <AutoGraphRoundedIcon fontSize="small" />,
      },
    ],
  },
  {
    key: 'saas-tech',
    exploreHref: '/industries/ecommerce',
    label: 'SaaS & Tech',
    headline: 'Shorten sales cycles and improve onboarding outcomes',
    details:
      'For complex products, Askable qualifies leads, explains technical value clearly, and supports onboarding with contextual voice assistance. Teams capture more qualified pipeline while reducing repetitive support load.',
    callouts: ['Intelligent lead qualification flows', 'Feature education on demand', 'Onboarding support at scale'],
    features: [
      {
        title: 'Intent Qualification',
        description:
          'Capture intent, company size, stack maturity, and urgency through dynamic qualification flows, then route each lead into the right demo, sales, or self-serve path.',
        icon: <QueryStatsRoundedIcon fontSize="small" />,
      },
      {
        title: 'Technical Discovery',
        description:
          'Handle API, architecture, pricing, and integration questions with knowledge-grounded responses so prospects get accurate technical clarity before speaking to sales.',
        icon: <LanguageRoundedIcon fontSize="small" />,
      },
      {
        title: 'Activation Workflows',
        description:
          'Reduce time-to-value with guided onboarding, milestone nudges, and escalation to humans when needed so new users reach first success faster.',
        icon: <SupportAgentRoundedIcon fontSize="small" />,
      },
    ],
  },
  {
    key: 'real-estate',
    exploreHref: '/industries/realestate',
    label: 'Real Estate',
    headline: 'Capture and qualify every property lead, 24/7',
    details:
      'Askable engages each inquiry instantly, captures buyer/renter requirements, and schedules site visits automatically. It keeps high-intent prospects warm and improves broker productivity.',
    callouts: ['Always-on lead intake', 'Automatic viewing coordination', 'Faster broker handoff with context'],
    features: [
      {
        title: 'Lead Qualification',
        description:
          'Collect buyer/renter budget, preferred localities, timeline, financing status, and property intent conversationally before assigning to an agent.',
        icon: <QueryStatsRoundedIcon fontSize="small" />,
      },
      {
        title: 'Visit Scheduling',
        description:
          'Coordinate site-visit slots across brokers, confirm availability in real time, and send reminders or reschedules through both voice and web conversations.',
        icon: <CalendarMonthRoundedIcon fontSize="small" />,
      },
      {
        title: 'Listing Intelligence',
        description:
          'Answer listing-specific questions on amenities, approvals, floor plans, neighborhoods, and pricing details instantly to keep prospects engaged through decision-making.',
        icon: <AutoGraphRoundedIcon fontSize="small" />,
      },
    ],
  },
  {
    key: 'bfsi',
    label: 'BFSI',
    headline: 'Deliver compliant, high-confidence customer conversations',
    details:
      'Askable supports BFSI teams with policy-aware voice automation for servicing, collections, and lead qualification. Institutions improve response speed while maintaining governance and consistency.',
    callouts: ['Compliance-aligned scripts', 'Secure customer servicing', 'Scalable support and recovery operations'],
    features: [
      {
        title: 'Compliance Guardrails',
        description:
          'Run policy-aligned scripts with configurable guardrails, auditable conversation trails, and controlled escalation paths for sensitive customer interactions.',
        icon: <GavelRoundedIcon fontSize="small" />,
      },
      {
        title: 'Financial Servicing',
        description:
          'Handle account servicing, eligibility checks, renewal status, and product queries quickly with consistent messaging across website and telephony channels.',
        icon: <SupportAgentRoundedIcon fontSize="small" />,
      },
      {
        title: 'Collections and Follow-up',
        description:
          'Automate reminder cadences and outreach journeys with respectful, personalized voice nudges that improve recovery outcomes without compromising customer experience.',
        icon: <AutoGraphRoundedIcon fontSize="small" />,
      },
    ],
  },
];

export const IndustrySolutionsSection: React.FC = () => {
  const [activeTab, setActiveTab] = React.useState(0);
  const handleTabChange = (_event: React.SyntheticEvent, newValue: number) => {
    setActiveTab(newValue);
  };

  const selected = INDUSTRY_SOLUTIONS[activeTab] ?? INDUSTRY_SOLUTIONS[0];

  return (
    <Box
      sx={{
        py: { xs: 7, md: 9 },
        background: '#f3f4f6',
      }}
    >
      <Container maxWidth="lg">
        <Stack spacing={4}>
          <Stack spacing={2} alignItems="center" textAlign="center">
            <Typography variant="h3" sx={{ color: '#0f172a', fontWeight: 800, lineHeight: 1.15, maxWidth: 900 }}>
              Powerful Voice AI Solutions Across Industries
            </Typography>
            <Typography sx={{ color: '#475569', maxWidth: 880 }}>
              Askable is designed with industry-specific intelligence to deliver relevant, compliant, and effective
              solutions across key verticals.
            </Typography>
          </Stack>

          <Box sx={{ display: 'flex', justifyContent: 'center' }}>
            <Tabs
              value={activeTab}
              onChange={handleTabChange}
              variant="scrollable"
              scrollButtons="auto"
              allowScrollButtonsMobile
              sx={{
                maxWidth: '100%',
                '& .MuiTabs-indicator': {
                  height: 3,
                  borderRadius: 10,
                  background: 'linear-gradient(90deg, #4f46e5 0%, #7c3aed 100%)',
                },
                '& .MuiTab-root': {
                  textTransform: 'none',
                  fontWeight: 800,
                  fontSize: { xs: '1.08rem', md: '1.22rem' },
                  color: '#64748b',
                  minHeight: 42,
                  '&.Mui-selected': {
                    color: '#4338ca',
                  },
                },
              }}
            >
              {INDUSTRY_SOLUTIONS.map((industry) => (
                <Tab key={industry.key} label={industry.label} />
              ))}
            </Tabs>
          </Box>

          <IndustrySolutionPanel industry={selected} />
        </Stack>
      </Container>
    </Box>
  );
};

export default IndustrySolutionsSection;

function IndustrySolutionPanel({ industry }: { industry: IndustrySolution }) {
  return (
    <Card
      sx={{
        borderRadius: 3,
        border: '1px solid #dbe7ff',
        boxShadow: 'none',
        background: 'linear-gradient(180deg, #eaf3ff 0%, #dde9ff 52%, #edf3ff 100%)',
      }}
    >
      <CardContent sx={{ p: { xs: 2.25, md: 3 } }}>
        <Stack spacing={3}>
          <Stack spacing={1.3}>
            <Typography variant="h4" sx={{ color: '#0f172a', fontWeight: 900, lineHeight: 1.2, fontSize: { xs: '1.8rem', md: '2.1rem' } }}>
              {industry.headline}
            </Typography>
            <Typography sx={{ color: '#475569', maxWidth: 980 }}>{industry.details}</Typography>
            <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
              {industry.callouts.map((callout) => (
                <Chip key={callout} label={callout} size="small" />
              ))}
            </Stack>
          </Stack>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 1fr))' },
              gap: 1.5,
            }}
          >
            {industry.features.map((feature) => (
              <Card key={feature.title} sx={{ borderRadius: 2.2, border: '1px solid #e2e8f0', boxShadow: 'none' }}>
                <CardContent sx={{ p: 1.8 }}>
                  <Stack spacing={1}>
                    <Stack direction="row" spacing={0.8} alignItems="center">
                      <Box sx={{ color: '#4f46e5', display: 'inline-flex' }}>{feature.icon}</Box>
                      <Typography sx={{ color: '#0f172a', fontWeight: 700, fontSize: 14.5 }}>{feature.title}</Typography>
                    </Stack>
                    <Typography sx={{ color: '#64748b', fontSize: 13.5, lineHeight: 1.55 }}>{feature.description}</Typography>
                  </Stack>
                </CardContent>
              </Card>
            ))}
          </Box>

          <Box>
            <Button
              component="a"
              href={industry.exploreHref ?? `/industries/${industry.key}`}
              variant="contained"
              endIcon={<ArrowOutwardRoundedIcon />}
              sx={{ textTransform: 'none', fontWeight: 700 }}
            >
              Explore more
            </Button>
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
}
