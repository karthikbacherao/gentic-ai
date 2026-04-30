'use client';

import React from 'react';
import { Accordion, AccordionDetails, AccordionSummary, Box, Container, Typography } from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { alpha } from '@mui/material/styles';
import type { GlossaryItem } from '@/cms/askable-seo-answer-content';

type FaqContent = typeof import('@/cms/askable-pricing').askablePricingPageContent.faq;

type Props = {
  content: FaqContent;
  glossaryItems?: GlossaryItem[];
  glossaryTitle?: string;
};

export default function PricingFAQ({ content, glossaryItems = [], glossaryTitle = 'Voice AI glossary' }: Props) {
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
        {glossaryItems.length > 0 ? (
          <Box sx={{ mt: 3.5, px: { xs: 0.5, sm: 1 } }}>
            <Typography sx={{ fontWeight: 700, color: 'text.primary', mb: 1.2 }}>{glossaryTitle}</Typography>
            {glossaryItems.map((item) => (
              <Box
                key={item.term}
                sx={{
                  display: 'grid',
                  gridTemplateColumns: { xs: '1fr', sm: 'minmax(110px, 140px) 1fr' },
                  columnGap: 1.2,
                  alignItems: 'start',
                  mb: 0.9,
                }}
              >
                <Typography
                  component="span"
                  sx={{ color: 'text.primary', fontWeight: 700, fontSize: { xs: 10.5, sm: 11 }, lineHeight: 1.4, pt: 0.1 }}
                >
                  {item.term}
                </Typography>
                <Typography sx={{ color: 'text.secondary', fontSize: { xs: 11, sm: 11.5 }, lineHeight: 1.45 }}>
                  {item.definition}
                </Typography>
              </Box>
            ))}
          </Box>
        ) : null}
      </Container>
    </Box>
  );
}
