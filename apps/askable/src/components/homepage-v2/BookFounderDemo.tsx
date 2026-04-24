'use client';

import React from 'react';
import { Avatar, Box, Button, Card, CardContent, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { askableHomepageV2Links } from '@/cms/askable-homepage-v2';

export default function BookFounderDemo() {
  return (
    <Card
      sx={{
        width: '100%',
        borderRadius: 2.5,
        border: `1px solid ${alpha('#7c3aed', 0.32)}`,
        background: 'linear-gradient(135deg, #6b5cff 0%, #7c3aed 48%, #a855f7 100%)',
        boxShadow: 'none',
      }}
    >
      <CardContent sx={{ p: { xs: 1.3, sm: 1.5 } }}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1.2}
          alignItems={{ xs: 'flex-start', sm: 'center' }}
          justifyContent="space-between"
        >
          <Stack direction="row" spacing={1} alignItems="center">
            <Avatar
              sx={{
                width: 34,
                height: 34,
                fontSize: 13,
                fontWeight: 800,
                color: '#4f46e5',
                bgcolor: '#ffffff',
              }}
            >
              KB
            </Avatar>
            <Box>
              <Typography sx={{ color: '#ffffff', fontWeight: 800, lineHeight: 1.2, fontSize: 14.5 }}>
                Talk to our Founder, Karthik Bacherao
              </Typography>
              <Typography sx={{ color: alpha('#ffffff', 0.9), fontSize: 12.8 }}>
                Get a focused product walkthrough tailored to your current support or sales workflow.
              </Typography>
            </Box>
          </Stack>
          <Button
            component="a"
            href={askableHomepageV2Links.ctas.homepage.bookFounderDemo}
            variant="contained"
            sx={{
              textTransform: 'none',
              fontWeight: 800,
              whiteSpace: 'nowrap',
              alignSelf: { xs: 'center', sm: 'auto' },
              bgcolor: '#ffffff',
              color: '#4338ca',
              '&:hover': { bgcolor: '#eef2ff' },
            }}
          >
            Book Founder Demo
          </Button>
        </Stack>
      </CardContent>
    </Card>
  );
}
