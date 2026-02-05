'use client';

import React from 'react';
import {
  Box,
  Container,
  Typography,
  Grid,
  Card,
  CardContent,
  Stack,
} from '@mui/material';
import { CheckCircle, Cancel } from '@mui/icons-material';

export type AgentsVsBotsContent = {
  title: string;
  subtitle: string;
  agents: { title: string; description: string }[];
  bots: { title: string; description: string }[];
};

const defaultContent: AgentsVsBotsContent = {
  title: 'Why AI Agents Beat Traditional Bots',
  subtitle:
    'Scripted chatbots follow flows. Askable agents understand context, your content, and intent—so every conversation feels human and gets results.',
  agents: [
    { title: 'Understands your business', description: 'Trained on your docs, products, and policies—not fixed scripts.' },
    { title: 'Natural conversation', description: 'Handles follow-ups, clarifications, and edge cases like a human.' },
    { title: 'Voice + text', description: 'Same intelligence on your website and on the phone.' },
    { title: 'Learns and improves', description: 'Stays up to date as you add content; no manual flow updates.' },
  ],
  bots: [
    { title: 'Rigid scripts', description: 'Only answers what’s in the flowchart; fails on new questions.' },
    { title: 'Repetitive flows', description: 'Forces users through menus; poor experience when intent doesn’t match.' },
    { title: 'Text-only', description: 'Separate voice solutions add cost and inconsistency.' },
    { title: 'High maintenance', description: 'Every new question or product means updating flows.' },
  ],
};

export default function AgentsVsBotsSection({ content }: { content?: Partial<AgentsVsBotsContent> }) {
  const data = { ...defaultContent, ...content };

  return (
    <Box
      sx={{
        py: { xs: 8, md: 12 },
        background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)',
        color: 'white',
      }}
    >
      <Container maxWidth="lg">
        <Stack spacing={2} textAlign="center" sx={{ mb: 6 }}>
          <Typography variant="h2" sx={{ fontWeight: 700, color: 'white', fontSize: { xs: '1.75rem', md: '2.5rem' } }}>
            {data.title}
          </Typography>
          <Typography variant="h6" sx={{ color: 'rgba(255,255,255,0.85)', maxWidth: 640, mx: 'auto', lineHeight: 1.6 }}>
            {data.subtitle}
          </Typography>
        </Stack>
        <Grid container spacing={4}>
          <Grid size={{ xs: 12, md: 6 }}>
            <Card
              sx={{
                height: '100%',
                borderRadius: 3,
                background: 'rgba(102, 126, 234, 0.15)',
                border: '1px solid rgba(102, 126, 234, 0.4)',
                boxShadow: 'none',
              }}
            >
              <CardContent sx={{ p: 4 }}>
                <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 3 }}>
                  <CheckCircle sx={{ color: '#667eea', fontSize: 28 }} />
                  <Typography variant="h5" sx={{ fontWeight: 700, color: 'white' }}>
                    Askable agents
                  </Typography>
                </Stack>
                <Stack spacing={2.5}>
                  {data.agents.map((item, i) => (
                    <Box key={i}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 600, color: 'white' }}>
                        {item.title}
                      </Typography>
                      <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.8)', lineHeight: 1.5 }}>
                        {item.description}
                      </Typography>
                    </Box>
                  ))}
                </Stack>
              </CardContent>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <Card
              sx={{
                height: '100%',
                borderRadius: 3,
                background: 'rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.12)',
                boxShadow: 'none',
              }}
            >
              <CardContent sx={{ p: 4 }}>
                <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 3 }}>
                  <Cancel sx={{ color: 'rgba(255,255,255,0.6)', fontSize: 28 }} />
                  <Typography variant="h5" sx={{ fontWeight: 700, color: 'rgba(255,255,255,0.9)' }}>
                    Traditional bots
                  </Typography>
                </Stack>
                <Stack spacing={2.5}>
                  {data.bots.map((item, i) => (
                    <Box key={i}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 600, color: 'rgba(255,255,255,0.9)' }}>
                        {item.title}
                      </Typography>
                      <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.65)', lineHeight: 1.5 }}>
                        {item.description}
                      </Typography>
                    </Box>
                  ))}
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
}
