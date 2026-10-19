import React from 'react';
import { Box, Card, CardContent, Container, Stack, Typography } from '@mui/material';
import type { GlossaryItem } from '@/cms/askable-seo-answer-content';

type GlossaryDefinitionBlockProps = {
  title: string;
  items: GlossaryItem[];
};

/** Server Component — glossary definitions available in raw HTML. */
export default function GlossaryDefinitionBlock({ title, items }: GlossaryDefinitionBlockProps) {
  return (
    <Box sx={{ py: { xs: 5, md: 7 }, bgcolor: '#ffffff' }}>
      <Container maxWidth="lg">
        <Stack spacing={2}>
          <Typography component="h2" variant="h4" sx={{ color: '#0f172a', fontWeight: 850 }}>
            {title}
          </Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' }, gap: 2 }}>
            {items.map((item) => (
              <Card key={item.term} sx={{ borderRadius: 3, border: '1px solid #e2e8f0', boxShadow: 'none' }}>
                <CardContent sx={{ p: 2.2 }}>
                  <Stack spacing={0.8}>
                    <Typography component="h3" sx={{ color: '#0f172a', fontWeight: 800 }}>
                      {item.term}
                    </Typography>
                    <Typography sx={{ color: '#475569' }}>{item.definition}</Typography>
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

