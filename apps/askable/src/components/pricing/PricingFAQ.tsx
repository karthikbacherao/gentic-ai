'use client';

import React from 'react';
import { Accordion, AccordionDetails, AccordionSummary, Box, Container, Typography } from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { alpha } from '@mui/material/styles';

type FaqContent = typeof import('@/cms/askable-pricing').askablePricingPageContent.faq;

type Props = { content: FaqContent };

export default function PricingFAQ({ content }: Props) {
  return (
    <Box component="section" sx={{ py: { xs: 5, md: 8 }, bgcolor: 'transparent' }}>
      <Container maxWidth="md">
        <Typography variant="h3" sx={{ fontWeight: 800, textAlign: 'center', mb: 3, letterSpacing: '-0.02em' }}>
          {content.title}
        </Typography>
        {content.items.map((item) => (
          <Accordion key={item.q} sx={{ mb: 1.25, border: `1px solid ${alpha('#0f172a', 0.09)}`, borderRadius: '10px !important', boxShadow: 'none' }}>
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Typography sx={{ fontWeight: 700 }}>{item.q}</Typography>
            </AccordionSummary>
            <AccordionDetails>
              <Typography color="text.secondary">{item.a}</Typography>
            </AccordionDetails>
          </Accordion>
        ))}
      </Container>
    </Box>
  );
}
