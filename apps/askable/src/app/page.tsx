import React from 'react';
import Link from 'next/link';
import { Container, Stack, Typography, Button } from '@mui/material';

export default function HomePage() {
  return (
    <Container maxWidth="md" sx={{ py: 6 }}>
      <Stack spacing={3}>
        <Typography variant="h3" fontWeight={700}>Askable</Typography>
        <Typography color="text.secondary">
          A simple website agent builder. Start by trying the chat demo.
        </Typography>
        <Stack direction="row" spacing={2}>
          <Button component={Link} href="/chat" variant="contained">Open Chat</Button>
        </Stack>
      </Stack>
    </Container>
  );
}


