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
  Typography,
} from '@mui/material';
import SupportAgentRoundedIcon from '@mui/icons-material/SupportAgentRounded';
import PhoneInTalkRoundedIcon from '@mui/icons-material/PhoneInTalkRounded';
import RecordVoiceOverRoundedIcon from '@mui/icons-material/RecordVoiceOverRounded';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import IntegrationInstructionsRoundedIcon from '@mui/icons-material/IntegrationInstructionsRounded';
import CampaignRoundedIcon from '@mui/icons-material/CampaignRounded';
import type { HomepageV2Option } from './version';
import { askableHomepageV2Links } from '@/cms/askable-homepage-v2';
import { trackPhoneCallLead } from '@/lib/utils/analytics';

type AgentTemplateSectionProps = {
  option: HomepageV2Option;
};

type AgentFeature = {
  label: string;
  icon: React.ReactNode;
};

type AgentTemplate = {
  name: string;
  agentId: string;
  avatarLabel: string;
  accent: string;
  description: string;
  features: AgentFeature[];
};

const ALL_AGENT_TEMPLATES: AgentTemplate[] = [
  {
    name: 'Customer Support Agent',
    agentId: 'askable-customer-support',
    avatarLabel: 'CS',
    accent: '#0ea5e9',
    description:
      'Resolve repetitive support questions, triage edge-cases, and hand off to humans with full context in one flow.',
    features: [
      { label: 'FAQ + Ticket Deflection', icon: <SupportAgentRoundedIcon fontSize="small" /> },
      { label: 'Smart Escalation Handoff', icon: <PhoneInTalkRoundedIcon fontSize="small" /> },
      { label: 'CRM Notes Sync', icon: <IntegrationInstructionsRoundedIcon fontSize="small" /> },
    ],
  },
  {
    name: '24/7 Receptionist Agent',
    agentId: 'askable-receptionist',
    avatarLabel: 'RX',
    accent: '#6366f1',
    description:
      'Greet callers and visitors around the clock, capture intent, and route every conversation to the right workflow.',
    features: [
      { label: 'Always-on Frontdesk Coverage', icon: <SupportAgentRoundedIcon fontSize="small" /> },
      { label: 'Smart Intent Routing', icon: <AutoAwesomeRoundedIcon fontSize="small" /> },
      { label: 'Website + Voice Handoff', icon: <RecordVoiceOverRoundedIcon fontSize="small" /> },
    ],
  },
  {
    name: 'Lead Qualification Agent',
    agentId: 'askable-lead-qualification',
    avatarLabel: 'LQ',
    accent: '#14b8a6',
    description:
      'Qualify inbound prospects in real time, enrich lead data, and push qualified opportunities directly to sales.',
    features: [
      { label: 'Intent + Budget Scoring', icon: <CampaignRoundedIcon fontSize="small" /> },
      { label: 'CRM Auto-enrichment', icon: <IntegrationInstructionsRoundedIcon fontSize="small" /> },
      { label: 'Instant Sales Routing', icon: <PhoneInTalkRoundedIcon fontSize="small" /> },
    ],
  },
  {
    name: 'Meeting Scheduling Agent',
    agentId: 'askable-meeting-scheduling',
    avatarLabel: 'MS',
    accent: '#3b82f6',
    description:
      'Book demos and follow-ups without back-and-forth using calendar-aware logic and timezone-safe scheduling.',
    features: [
      { label: 'Calendar-aware Booking', icon: <CampaignRoundedIcon fontSize="small" /> },
      { label: 'Auto Reminders', icon: <PhoneInTalkRoundedIcon fontSize="small" /> },
      { label: 'Reschedule Automation', icon: <AutoAwesomeRoundedIcon fontSize="small" /> },
    ],
  },
  {
    name: 'Site Visit Booking Agent',
    agentId: 'askable-site-visit-booking',
    avatarLabel: 'SV',
    accent: '#a855f7',
    description:
      'Perfect for real estate and field teams: coordinate site visits, confirm availability, and reduce drop-offs.',
    features: [
      { label: 'Slot Discovery + Confirmation', icon: <CampaignRoundedIcon fontSize="small" /> },
      { label: 'Call + WhatsApp Follow-up', icon: <PhoneInTalkRoundedIcon fontSize="small" /> },
      { label: 'Lead Context Capture', icon: <IntegrationInstructionsRoundedIcon fontSize="small" /> },
    ],
  },
  {
    name: 'FAQ Answering Agent',
    agentId: 'askable-faq',
    avatarLabel: 'FAQ',
    accent: '#8b5cf6',
    description:
      'Answer common questions instantly across website and phone, grounded in your docs and business rules.',
    features: [
      { label: 'Knowledge-Grounded Replies', icon: <AutoAwesomeRoundedIcon fontSize="small" /> },
      { label: '45+ Languages', icon: <RecordVoiceOverRoundedIcon fontSize="small" /> },
      { label: 'Sub-second Voice Response', icon: <PhoneInTalkRoundedIcon fontSize="small" /> },
    ],
  },
  {
    name: 'Website Agent',
    agentId: 'askable-website',
    avatarLabel: 'WA',
    accent: '#0ea5e9',
    description:
      'Handle website conversations with guided journeys for support, qualification, onboarding, and conversion.',
    features: [
      { label: 'Website Chat + Voice', icon: <RecordVoiceOverRoundedIcon fontSize="small" /> },
      { label: 'Conversion Flow Templates', icon: <AutoAwesomeRoundedIcon fontSize="small" /> },
      { label: 'Pixel + Analytics Events', icon: <IntegrationInstructionsRoundedIcon fontSize="small" /> },
    ],
  },
  {
    name: 'Telephony Agent',
    agentId: 'askable-telephony',
    avatarLabel: 'TA',
    accent: '#fb7185',
    description:
      'Run inbound and outbound voice operations with low latency, natural turn-taking, and reliable escalation.',
    features: [
      { label: 'Inbound + Outbound Calling', icon: <PhoneInTalkRoundedIcon fontSize="small" /> },
      { label: 'Human-like Prosody', icon: <RecordVoiceOverRoundedIcon fontSize="small" /> },
      { label: 'Warm Transfer Flows', icon: <SupportAgentRoundedIcon fontSize="small" /> },
    ],
  },
  {
    name: 'Sales Enablement Agent',
    agentId: 'askable-sales',
    avatarLabel: 'SE',
    accent: '#f97316',
    description:
      'Qualify intent, handle objections, and trigger outbound calls so your reps only engage high-intent buyers.',
    features: [
      { label: 'Lead Qualification', icon: <CampaignRoundedIcon fontSize="small" /> },
      { label: 'Outbound Dial Trigger', icon: <PhoneInTalkRoundedIcon fontSize="small" /> },
      { label: 'Calendar + CRM Integrations', icon: <IntegrationInstructionsRoundedIcon fontSize="small" /> },
    ],
  },
];

// Section-level configuration: keep only the top N agents visible on page.
const VISIBLE_AGENT_COUNT = 3;

export default function AgentTemplateSection({ option }: AgentTemplateSectionProps) {
  void option;

  const handleDialAgent = React.useCallback(() => {
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    const locale = navigator.language || '';
    const isIndia = timezone === 'Asia/Kolkata' || locale.toLowerCase().includes('-in');
    const phoneNumber = isIndia
      ? askableHomepageV2Links.phone.askableSales.india
      : askableHomepageV2Links.phone.askableSales.us;
    trackPhoneCallLead('agent_template', { method: 'tel', region: isIndia ? 'in' : 'us' });
    window.location.href = `tel:${phoneNumber}`;
  }, []);

  return (
    <Box
      sx={{
        py: { xs: 7, md: 9 },
        display: 'flex',
        alignItems: 'center',
        background: 'linear-gradient(180deg, #f1e8ff 0%, #e6d8ff 52%, #eee3ff 100%)',
      }}
    >
      <Container maxWidth="lg">
        <Stack spacing={3} sx={{ mb: 4 }} alignItems="center">
          <Typography variant="overline" sx={{ color: '#475569', letterSpacing: 1.2, fontWeight: 700 }}>
            Ready to Deploy Agents
          </Typography>
          <Typography variant="h3" sx={{ fontWeight: 800, color: '#0f172a', lineHeight: 1.15, textAlign: 'center' }}>
            Deploy in Minutes, Not Months
          </Typography>
          <Typography sx={{ color: '#475569', maxWidth: 920, textAlign: 'center' }}>
            From customer support and FAQ answering to sales enablement and follow-ups, there is an Askable agent for
            each use case. Launch instantly with prebuilt templates, then customize behavior, routing, and integrations
            as your team scales.
          </Typography>
        </Stack>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 1fr))' },
            gap: 2,
          }}
        >
          {ALL_AGENT_TEMPLATES.slice(0, VISIBLE_AGENT_COUNT).map((agent) => (
            <AgentCard key={agent.name} agent={agent} onDialAgent={handleDialAgent} />
          ))}
        </Box>

        <Box sx={{ mt: 2.5, display: 'flex', justifyContent: 'center' }}>
          <Button component="a" href={askableHomepageV2Links.ctas.agentTemplates.exploreMoreAgents} variant="outlined" sx={{ textTransform: 'none', fontWeight: 700 }}>
            Explore more agents
          </Button>
        </Box>
      </Container>
    </Box>
  );
}

function AgentCard({ agent, onDialAgent }: { agent: AgentTemplate; onDialAgent: () => void }) {
  return (
    <Card sx={{ borderRadius: 3, border: '1px solid #e2e8f0', boxShadow: 'none', height: '100%' }}>
      <CardContent sx={{ p: { xs: 2, md: 2.4 }, display: 'flex', flexDirection: 'column', gap: 1.35, height: '100%' }}>
        <Stack direction="row" spacing={1.15} alignItems="center">
          <Avatar
            sx={{
              bgcolor: `${agent.accent}22`,
              color: agent.accent,
              width: 42,
              height: 42,
              fontWeight: 800,
              fontSize: 14,
            }}
          >
            {agent.avatarLabel}
          </Avatar>
          <Box>
            <Typography sx={{ fontWeight: 800, color: '#0f172a', lineHeight: 1.2 }}>{agent.name}</Typography>
            <Stack direction="row" spacing={0.7} sx={{ mt: 0.5 }}>
              <Chip size="small" label="Website" />
              <Chip size="small" label="Telephony" />
            </Stack>
          </Box>
        </Stack>

        <Typography sx={{ color: '#475569', fontSize: 14.5, minHeight: 58 }}>{agent.description}</Typography>

        <Stack spacing={0.55}>
          {agent.features.map((f) => (
            <Stack key={f.label} direction="row" spacing={0.8} alignItems="center">
              <Box sx={{ color: '#6366f1', display: 'inline-flex' }}>{f.icon}</Box>
              <Typography sx={{ color: '#334155', fontSize: 13.5 }}>{f.label}</Typography>
            </Stack>
          ))}
        </Stack>

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ mt: 'auto' }}>
          <Button component="a" href={`/agent/${agent.agentId}?auto-start=true`} variant="contained" sx={{ textTransform: 'none', fontWeight: 700, flex: 1 }}>
            Click to speak
          </Button>
          <Button
            onClick={onDialAgent}
            variant="outlined"
            startIcon={<PhoneInTalkRoundedIcon />}
            sx={{ textTransform: 'none', fontWeight: 700, flex: 1 }}
          >
            Dial agent
          </Button>
        </Stack>
      </CardContent>
    </Card>
  );
}
