import React from 'react';
import { Box, Card, CardContent, Container, Stack, Typography } from '@mui/material';
import type { AnswerSnippetItem } from '@/cms/askable-seo-answer-content';

type AnswerSnippetBlockProps = {
  title: string;
  items: AnswerSnippetItem[];
};

/** Server Component — crawlers see Q&A copy without client JS. */
export default function AnswerSnippetBlock({ title, items }: AnswerSnippetBlockProps) {
  return (
    <Box sx={{ py: { xs: 5, md: 7 }, bgcolor: '#f8fafc' }}>
      <Container maxWidth="lg">
        <Stack spacing={2}>
          <Typography component="h2" variant="h4" sx={{ color: '#0f172a', fontWeight: 850 }}>
            {title}
          </Typography>
          <Stack spacing={1.6}>
            {items.map((item) => (
              <Card key={item.question} sx={{ borderRadius: 3, border: '1px solid #e2e8f0', boxShadow: 'none' }}>
                <CardContent sx={{ p: 2.4 }}>
                  <Stack spacing={0.9}>
                    <Typography component="h3" sx={{ color: '#0f172a', fontWeight: 800 }}>
                      {item.question}
                    </Typography>
                    <Typography sx={{ color: '#1e293b', fontWeight: 700 }}>{item.shortAnswer}</Typography>
                    <Typography sx={{ color: '#475569' }}>{item.expandedExplanation}</Typography>
                    {item.proofPoint ? (
                      <Typography sx={{ color: '#334155', fontSize: 13.5 }}>Proof: {item.proofPoint}</Typography>
                    ) : null}
                  </Stack>
                </CardContent>
              </Card>
            ))}
          </Stack>
        </Stack>
      </Container>
    </Box>
  );
}

