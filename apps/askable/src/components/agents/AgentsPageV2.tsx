'use client';

import React from 'react';
import {
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import PhoneInTalkRoundedIcon from '@mui/icons-material/PhoneInTalkRounded';
import SupportAgentRoundedIcon from '@mui/icons-material/SupportAgentRounded';
import CampaignRoundedIcon from '@mui/icons-material/CampaignRounded';
import CalendarMonthRoundedIcon from '@mui/icons-material/CalendarMonthRounded';
import HelpOutlineRoundedIcon from '@mui/icons-material/HelpOutlineRounded';
import HomeWorkRoundedIcon from '@mui/icons-material/HomeWorkRounded';
import RecordVoiceOverRoundedIcon from '@mui/icons-material/RecordVoiceOverRounded';
import { alpha } from '@mui/material/styles';
import MegaMenuNavbar from '@/components/homepage-v2/MegaMenuNavbar';
import HomepageV3Footer from '@/components/homepage-v3/HomepageV3Footer';
import { askableHomepageV2Links } from '@/cms/askable-homepage-v2';
import { askableHomepageV3Footer, askableHomepageV3Nav } from '@/cms/askable-homepage-v3';
import { trackPhoneCallLead } from '@/lib/utils/analytics';

type Channel = 'website' | 'telephony';
type UseCase = 'support' | 'sales' | 'scheduling' | 'faq' | 'reception' | 'real-estate';

type AgentItem = {
  id: string;
  agentId: string;
  name: string;
  description: string;
  avatarLabel: string;
  accent: string;
  channels: Channel[];
  useCases: UseCase[];
  href: string;
  features: string[];
};

const AGENTS: AgentItem[] = [
  {
    id: 'customer-support',
    agentId: 'askable-customer-support',
    name: 'Customer Support Agent',
    description: 'Deflect repetitive tickets, resolve FAQs instantly, and escalate with complete context.',
    avatarLabel: 'CS',
    accent: '#0ea5e9',
    channels: ['website', 'telephony'],
    useCases: ['support'],
    href: askableHomepageV2Links.navbar.product.customerSupportAgent,
    features: ['Ticket Deflection', 'Context Handoff', 'CRM Notes Sync'],
  },
  {
    id: 'receptionist',
    agentId: 'askable-receptionist',
    name: '24/7 Receptionist Agent',
    description: 'Capture every inquiry, route calls smartly, and qualify visitors around the clock.',
    avatarLabel: 'RX',
    accent: '#6366f1',
    channels: ['website', 'telephony'],
    useCases: ['reception', 'support'],
    href: askableHomepageV2Links.navbar.product.receptionistAgent,
    features: ['Always-on Coverage', 'Smart Routing', 'Intent Capture'],
  },
  {
    id: 'lead-qualification',
    agentId: 'askable-lead-qualification',
    name: 'Lead Qualification Agent',
    description: 'Qualify intent in real time and route high-quality opportunities to your team.',
    avatarLabel: 'LQ',
    accent: '#14b8a6',
    channels: ['website', 'telephony'],
    useCases: ['sales'],
    href: askableHomepageV2Links.navbar.product.leadQualificationAgent,
    features: ['Intent Scoring', 'Auto Qualification', 'Sales Routing'],
  },
  {
    id: 'meeting-scheduling',
    agentId: 'askable-meeting-scheduling',
    name: 'Meeting Scheduling Agent',
    description: 'Book meetings with calendar-aware logic and automated reminders.',
    avatarLabel: 'MS',
    accent: '#3b82f6',
    channels: ['website', 'telephony'],
    useCases: ['scheduling', 'sales'],
    href: askableHomepageV2Links.navbar.product.meetingSchedulingAgent,
    features: ['Calendar Sync', 'Reminder Flows', 'No-show Reduction'],
  },
  {
    id: 'site-visit-booking',
    agentId: 'askable-site-visit-booking',
    name: 'Site Visit Booking Agent',
    description: 'Coordinate property or field visits with confirmation and follow-up journeys.',
    avatarLabel: 'SV',
    accent: '#a855f7',
    channels: ['website', 'telephony'],
    useCases: ['scheduling', 'real-estate'],
    href: askableHomepageV2Links.navbar.product.siteVisitBookingAgent,
    features: ['Slot Coordination', 'Visit Confirmation', 'Follow-up Calls'],
  },
  {
    id: 'faq-answering',
    agentId: 'askable-faq',
    name: 'FAQ Answering Agent',
    description: 'Answer high-frequency questions from docs and policies with grounded responses.',
    avatarLabel: 'FAQ',
    accent: '#8b5cf6',
    channels: ['website', 'telephony'],
    useCases: ['faq', 'support'],
    href: askableHomepageV2Links.navbar.resources.documentation,
    features: ['Knowledge Grounding', 'Sub-second Replies', 'Multilingual Support'],
  },
  {
    id: 'website-agent',
    agentId: 'askable-website',
    name: 'Website Agent',
    description: 'Optimized for embedded web experiences, onboarding, and guided journeys.',
    avatarLabel: 'WA',
    accent: '#0284c7',
    channels: ['website'],
    useCases: ['support', 'sales', 'faq'],
    href: askableHomepageV2Links.navbar.product.websiteAgents,
    features: ['Web Chat + Voice', 'Lead Capture', 'Conversion Flows'],
  },
  {
    id: 'telephony-agent',
    agentId: 'askable-telephony',
    name: 'Telephony Agent',
    description: 'Run inbound and outbound voice workflows with natural turn-taking.',
    avatarLabel: 'TA',
    accent: '#f97316',
    channels: ['telephony'],
    useCases: ['support', 'sales', 'reception'],
    href: askableHomepageV2Links.navbar.product.telephonyAgents,
    features: ['Inbound + Outbound', 'Warm Transfers', 'Call Summaries'],
  },
  {
    id: 'sales-enablement',
    agentId: 'askable-sales',
    name: 'Sales Enablement Agent',
    description: 'Handle objections, qualify buyers, and trigger outbound follow-ups.',
    avatarLabel: 'SE',
    accent: '#f43f5e',
    channels: ['website', 'telephony'],
    useCases: ['sales'],
    href: askableHomepageV2Links.navbar.product.leadQualificationAgent,
    features: ['Objection Handling', 'Outbound Trigger', 'CRM Integrations'],
  },
];

const USE_CASE_LABELS: Record<UseCase, string> = {
  support: 'Support',
  sales: 'Sales',
  scheduling: 'Scheduling',
  faq: 'FAQ',
  reception: 'Reception',
  'real-estate': 'Real Estate',
};

export default function AgentsPageV2() {
  const [query, setQuery] = React.useState('');
  const [channel, setChannel] = React.useState<'all' | Channel>('all');
  const [useCase, setUseCase] = React.useState<'all' | UseCase>('all');

  const filtered = React.useMemo(() => {
    return AGENTS.filter((agent) => {
      const byChannel = channel === 'all' ? true : agent.channels.includes(channel);
      const byUseCase = useCase === 'all' ? true : agent.useCases.includes(useCase);
      const q = query.trim().toLowerCase();
      const byQuery =
        !q ||
        agent.name.toLowerCase().includes(q) ||
        agent.description.toLowerCase().includes(q) ||
        agent.features.some((f) => f.toLowerCase().includes(q));
      return byChannel && byUseCase && byQuery;
    });
  }, [channel, query, useCase]);

  const handleDialAgent = React.useCallback(() => {
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    const locale = navigator.language || '';
    const isIndia = timezone === 'Asia/Kolkata' || locale.toLowerCase().includes('-in');
    const phoneNumber = isIndia
      ? askableHomepageV2Links.phone.askableSales.india
      : askableHomepageV2Links.phone.askableSales.us;
    trackPhoneCallLead('agents_page', { method: 'tel', region: isIndia ? 'in' : 'us' });
    window.location.href = `tel:${phoneNumber}`;
  }, []);

  return (
    <Box sx={{ background: 'linear-gradient(180deg, #f3f7ff 0%, #e9f0ff 52%, #f4f8ff 100%)' }}>
      <Box sx={{ position: 'sticky', top: 0, zIndex: 50 }}>
        <MegaMenuNavbar />
      </Box>

      <Box sx={{ minHeight: '100vh', py: { xs: 7, md: 9 } }}>
        <Container maxWidth="lg">
          <Stack spacing={3} sx={{ mb: 4 }}>
            <Typography variant="overline" sx={{ color: '#475569', letterSpacing: 1.2, fontWeight: 700 }}>
              Agent Library
            </Typography>
            <Typography variant="h2" sx={{ fontWeight: 850, color: '#0f172a', lineHeight: 1.1, fontSize: { xs: '2rem', md: '2.8rem' } }}>
              Explore agents built for every business workflow
            </Typography>
            <Typography sx={{ color: '#475569', maxWidth: 940 }}>
              Browse all Askable agents and filter by channel or use case to find the best fit for customer support,
              FAQ answering, sales enablement, scheduling, and beyond.
            </Typography>
          </Stack>

          <Stack spacing={1.5} sx={{ mb: 3 }}>
            <TextField
              placeholder="Search agents by name, capability, or feature..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              fullWidth
              sx={{ '& .MuiOutlinedInput-root': { bgcolor: '#ffffff', borderRadius: 2 } }}
            />

            <Stack direction={{ xs: 'column', md: 'row' }} spacing={1} alignItems={{ md: 'center' }}>
              <ToggleButtonGroup
                exclusive
                value={channel}
                onChange={(_, v) => v && setChannel(v)}
                size="small"
              >
                <ToggleButton value="all">All channels</ToggleButton>
                <ToggleButton value="website">Website</ToggleButton>
                <ToggleButton value="telephony">Telephony</ToggleButton>
              </ToggleButtonGroup>
              <ToggleButtonGroup
                exclusive
                value={useCase}
                onChange={(_, v) => v && setUseCase(v)}
                size="small"
              >
                <ToggleButton value="all">All use cases</ToggleButton>
                <ToggleButton value="support">Support</ToggleButton>
                <ToggleButton value="sales">Sales</ToggleButton>
                <ToggleButton value="faq">FAQ</ToggleButton>
                <ToggleButton value="scheduling">Scheduling</ToggleButton>
              </ToggleButtonGroup>
            </Stack>
          </Stack>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 1fr))' },
              gap: 2,
            }}
          >
            {filtered.map((agent) => (
              <Card key={agent.id} sx={{ borderRadius: 3, border: '1px solid #e2e8f0', boxShadow: 'none' }}>
                <CardContent sx={{ p: { xs: 2, md: 2.4 }, display: 'flex', flexDirection: 'column', gap: 1.2, height: '100%' }}>
                  <Stack direction="row" spacing={1.1} alignItems="center">
                    <Avatar
                      sx={{
                        bgcolor: `${agent.accent}22`,
                        color: agent.accent,
                        width: 40,
                        height: 40,
                        fontWeight: 800,
                        fontSize: 13.5,
                      }}
                    >
                      {agent.avatarLabel}
                    </Avatar>
                    <Box>
                      <Typography sx={{ fontWeight: 800, color: '#0f172a', lineHeight: 1.2 }}>{agent.name}</Typography>
                      <Stack direction="row" spacing={0.7} sx={{ mt: 0.45 }}>
                        <Chip size="small" label="Website" variant={agent.channels.includes('website') ? 'filled' : 'outlined'} />
                        <Chip size="small" label="Telephony" variant={agent.channels.includes('telephony') ? 'filled' : 'outlined'} />
                      </Stack>
                    </Box>
                  </Stack>

                  <Typography sx={{ color: '#475569', fontSize: 14 }}>{agent.description}</Typography>

                  <Stack direction="row" useFlexGap flexWrap="wrap" spacing={0.6}>
                    {agent.useCases.map((u) => (
                      <Chip key={u} size="small" label={USE_CASE_LABELS[u]} variant="outlined" />
                    ))}
                  </Stack>

                  <Stack spacing={0.45}>
                    {agent.features.slice(0, 3).map((feature) => (
                      <Stack key={feature} direction="row" spacing={0.7} alignItems="center">
                        <FeatureIcon feature={feature} />
                        <Typography sx={{ color: '#334155', fontSize: 13.5 }}>{feature}</Typography>
                      </Stack>
                    ))}
                  </Stack>

                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ mt: 'auto' }}>
                    <Button
                      component="a"
                      href={`/agent/${agent.agentId}?auto-start=true`}
                      variant="contained"
                      sx={{ textTransform: 'none', fontWeight: 700, flex: 1 }}
                    >
                      Click to speak
                    </Button>
                    <Button
                      onClick={handleDialAgent}
                      variant="outlined"
                      startIcon={<PhoneInTalkRoundedIcon />}
                      sx={{ textTransform: 'none', fontWeight: 700, flex: 1 }}
                    >
                      Dial agent
                    </Button>
                  </Stack>

                  <Button
                    component="a"
                    href={agent.href}
                    variant="text"
                    sx={{ textTransform: 'none', alignSelf: 'flex-start', px: 0, fontWeight: 700 }}
                  >
                    View details
                  </Button>
                </CardContent>
              </Card>
            ))}
          </Box>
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

function FeatureIcon({ feature }: { feature: string }) {
  const lower = feature.toLowerCase();
  if (lower.includes('support') || lower.includes('ticket')) return <SupportAgentRoundedIcon sx={{ fontSize: 16, color: '#6366f1' }} />;
  if (lower.includes('sales') || lower.includes('lead')) return <CampaignRoundedIcon sx={{ fontSize: 16, color: '#6366f1' }} />;
  if (lower.includes('calendar') || lower.includes('schedule')) return <CalendarMonthRoundedIcon sx={{ fontSize: 16, color: '#6366f1' }} />;
  if (lower.includes('faq') || lower.includes('knowledge')) return <HelpOutlineRoundedIcon sx={{ fontSize: 16, color: '#6366f1' }} />;
  if (lower.includes('visit') || lower.includes('property')) return <HomeWorkRoundedIcon sx={{ fontSize: 16, color: '#6366f1' }} />;
  return <RecordVoiceOverRoundedIcon sx={{ fontSize: 16, color: '#6366f1' }} />;
}

