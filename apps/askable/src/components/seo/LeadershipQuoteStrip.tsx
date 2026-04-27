'use client';

import React from 'react';
import { Avatar, Box, Card, CardContent, Container, Stack, Typography } from '@mui/material';

export type LeadershipQuote = {
  name: string;
  role: string;
  quote: string;
  linkedinUrl: string;
};

type LeadershipQuoteStripProps = {
  eyebrow?: string;
  title?: string;
  quotes: LeadershipQuote[];
};

export default function LeadershipQuoteStrip({
  eyebrow = 'Leadership Perspective',
  title = 'Direct guidance from Askable by Gentic AI leadership',
  quotes,
}: LeadershipQuoteStripProps) {
  return (
    <Box sx={{ py: { xs: 6, md: 8 }, bgcolor: '#f8fafc' }}>
      <Container maxWidth="lg">
        <Stack spacing={2.2}>
          <Typography variant="overline" sx={{ color: '#475569', letterSpacing: 1.1, fontWeight: 700 }}>
            {eyebrow}
          </Typography>
          <Typography variant="h4" sx={{ color: '#0f172a', fontWeight: 800, lineHeight: 1.2 }}>
            {title}
          </Typography>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: `repeat(${Math.min(2, Math.max(1, quotes.length))}, minmax(0, 1fr))` },
              gap: 2,
            }}
          >
            {quotes.map((item) => (
              <Card key={`${item.name}-${item.role}`} sx={{ borderRadius: 3, border: '1px solid #e2e8f0', boxShadow: 'none' }}>
                <CardContent sx={{ p: 2.5 }}>
                  <Stack spacing={1.15}>
                    <Typography sx={{ color: '#334155', lineHeight: 1.7 }}>"{item.quote}"</Typography>
                    <Stack direction="row" spacing={1.1} alignItems="center">
                      <Avatar sx={{ bgcolor: '#e0e7ff', color: '#3730a3', fontWeight: 800, width: 34, height: 34 }}>
                        {item.name
                          .split(' ')
                          .map((part) => part[0])
                          .join('')
                          .slice(0, 2)
                          .toUpperCase()}
                      </Avatar>
                      <Box>
                        <Typography sx={{ color: '#0f172a', fontWeight: 800 }}>{item.name}</Typography>
                        <Typography sx={{ color: '#64748b', fontSize: 13 }}>{item.role}</Typography>
                      </Box>
                    </Stack>
                    <Typography
                      component="a"
                      href={item.linkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      sx={{ color: '#4338ca', fontWeight: 700, textDecoration: 'none', fontSize: 14 }}
                    >
                      View LinkedIn profile
                    </Typography>
                  </Stack>
                </CardContent>
              </Card>
            ))}
          </Box>
        </Stack>
      </Container>
    </Box>
  );
}

