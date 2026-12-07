'use client';

import Accordion from '@mui/material/Accordion';
import AccordionDetails from '@mui/material/AccordionDetails';
import AccordionSummary from '@mui/material/AccordionSummary';
import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { ChevronDown } from 'lucide-react';
import { launchOsFaqSection, launchOsIds } from '@/cms/launchos';
import { launchOsSeoAnswerContent } from '@/cms/launchos-seo';

/** Visible bottom-of-page FAQ + glossary for SEO/AEO (technical terms preserved here). */
export function SeoAeoSection() {
  const faq = launchOsSeoAnswerContent.faq;
  const glossary = launchOsSeoAnswerContent.glossary;

  return (
    <Box
      id={launchOsIds.faq.section}
      component="section"
      sx={{
        py: { xs: 8, md: 10 },
        borderTop: '1px solid',
        borderColor: 'divider',
        bgcolor: 'rgba(2, 6, 23, 0.55)',
        scrollMarginTop: { xs: 24, md: 32 },
      }}
    >
      <Container maxWidth="lg">
        <Stack spacing={1.5} sx={{ mb: { xs: 4, md: 5 }, maxWidth: 760 }}>
          <Typography
            variant="overline"
            sx={{ color: '#a5b4fc', letterSpacing: '0.14em', fontWeight: 700 }}
          >
            {launchOsFaqSection.eyebrow}
          </Typography>
          <Typography variant="h2" sx={{ fontSize: { xs: '1.8rem', md: '2.35rem' } }}>
            {launchOsFaqSection.title}
          </Typography>
          <Typography color="text.secondary" sx={{ fontSize: '1.05rem', lineHeight: 1.6 }}>
            {launchOsFaqSection.subtitle}
          </Typography>
        </Stack>

        <Stack spacing={1.25} sx={{ mb: { xs: 5, md: 7 } }}>
          {faq.map((item) => (
            <Accordion
              key={item.question}
              disableGutters
              elevation={0}
              sx={{
                bgcolor: 'rgba(15, 23, 42, 0.72)',
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: '12px !important',
                '&:before': { display: 'none' },
              }}
            >
              <AccordionSummary
                expandIcon={<ChevronDown size={18} color="#a5b4fc" aria-hidden />}
                sx={{ px: 2, minHeight: 56 }}
              >
                <Typography fontWeight={650}>{item.question}</Typography>
              </AccordionSummary>
              <AccordionDetails sx={{ px: 2, pb: 2.25 }}>
                <Typography color="text.secondary" sx={{ lineHeight: 1.7 }}>
                  {item.answer}
                </Typography>
              </AccordionDetails>
            </Accordion>
          ))}
        </Stack>

        <Box id={launchOsIds.faq.glossary}>
          <Stack spacing={1.25} sx={{ mb: 3, maxWidth: 760 }}>
            <Typography variant="h3" sx={{ fontSize: { xs: '1.35rem', md: '1.6rem' } }}>
              {launchOsFaqSection.glossaryTitle}
            </Typography>
            <Typography color="text.secondary" sx={{ lineHeight: 1.6 }}>
              {launchOsFaqSection.glossarySubtitle}
            </Typography>
          </Stack>

          <Stack spacing={2}>
            {glossary.items.map((item) => (
              <Box
                key={item.term}
                sx={{
                  p: 2.25,
                  borderRadius: 2,
                  border: '1px solid',
                  borderColor: 'divider',
                  bgcolor: 'rgba(15, 23, 42, 0.55)',
                }}
              >
                <Typography fontWeight={700} sx={{ mb: 0.75 }}>
                  {item.term}
                </Typography>
                <Typography color="text.secondary" sx={{ lineHeight: 1.65 }}>
                  {item.definition}
                </Typography>
              </Box>
            ))}
          </Stack>
        </Box>
      </Container>
    </Box>
  );
}
