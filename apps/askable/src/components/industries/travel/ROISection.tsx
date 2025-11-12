'use client';

import React from 'react';
import {
  Box,
  Container,
  Typography,
  Grid,
  Card,
  CardContent,
  useTheme,
} from '@mui/material';
import {
  CheckCircle,
} from '@mui/icons-material';

export default function ROISection() {
  const theme = useTheme();

  const roiPoints = [
    {
      title: '30-40% Reduction in Call Center OpEx',
      description: 'By automating high-AHT policy and refund calls.',
    },
    {
      title: '8-12% Shift to Direct Bookings',
      description: 'By converting hotel website visitors before they defect to a high-commission OTA.',
    },
    {
      title: '10-15% Increase in Average Order Value (AOV)',
      description: 'By using conversational AI to intelligently upsell ancillary services to OTAs and Airlines.',
    },
    {
      title: '40% Deflection of Standard Front Desk Calls',
      description: 'By handling routine guest inquiries, freeing staff for high-value service.',
    },
  ];

  return (
    <Box
      sx={{
        py: { xs: 8, md: 12 },
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        position: 'relative',
        '&::before': {
          content: '""',
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'radial-gradient(circle at 20% 80%, rgba(255, 255, 255, 0.1) 0%, transparent 50%), radial-gradient(circle at 80% 20%, rgba(255, 255, 255, 0.1) 0%, transparent 50%)',
          pointerEvents: 'none',
        },
      }}
    >
      <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 1 }}>
        <Box sx={{ textAlign: 'center', mb: 8 }}>
          <Typography
            variant="h2"
            sx={{
              fontSize: { xs: '2rem', md: '3rem' },
              fontWeight: 700,
              color: 'white',
              mb: 3,
            }}
          >
            📈 Your New Bottom Line: Stop Leaking Revenue. Start Seeing ROI.
          </Typography>
          <Typography
            variant="h6"
            sx={{
              color: 'rgba(255, 255, 255, 0.9)',
              maxWidth: 800,
              mx: 'auto',
              lineHeight: 1.6,
              mb: 2,
            }}
          >
            Integrating Askable isn't a cost center; it's your most powerful profit driver. Here is the data-backed impact you can present to your board:
          </Typography>
        </Box>

        <Grid container spacing={4}>
          {roiPoints.map((point, index) => (
            <Grid key={index} size={{ xs: 12, md: 6 }}>
              <Card
                sx={{
                  height: '100%',
                  borderRadius: 3,
                  background: 'rgba(255, 255, 255, 0.95)',
                  backdropFilter: 'blur(10px)',
                  boxShadow: '0 10px 40px rgba(0, 0, 0, 0.1)',
                  transition: 'all 0.3s ease',
                  '&:hover': {
                    transform: 'translateY(-8px)',
                    boxShadow: '0 20px 60px rgba(0, 0, 0, 0.15)',
                  },
                }}
              >
                <CardContent sx={{ p: 4, height: '100%', display: 'flex', alignItems: 'flex-start', gap: 2 }}>
                  <CheckCircle sx={{ fontSize: '2rem', color: '#4CAF50', flexShrink: 0, mt: 0.5 }} />
                  <Box>
                    <Typography
                      variant="h6"
                      sx={{
                        fontWeight: 600,
                        color: '#1a202c',
                        mb: 1,
                      }}
                    >
                      {point.title}
                    </Typography>
                    <Typography
                      variant="body1"
                      sx={{
                        color: '#4a5568',
                        lineHeight: 1.6,
                      }}
                    >
                      {point.description}
                    </Typography>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Container>
    </Box>
  );
}

