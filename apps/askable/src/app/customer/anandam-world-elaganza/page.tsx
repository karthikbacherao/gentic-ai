'use client';

import React from 'react';
import { Box } from '@mui/material';
import Image from 'next/image';
import Script from 'next/script';

const IMAGE_URL = 'https://askable.gentic.in/anandam-world-city-homepage.png';

export default function AnandamWorldElaganzaPage() {
  return (
    <>
      <Box
        sx={{
          margin: 0,
          padding: 0,
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#000',
        }}
      >
        <Box
          sx={{
            position: 'relative',
            width: '100%',
            maxWidth: 1600,
            height: { xs: '80vh', md: '100vh' },
          }}
        >
          <Image
            src={IMAGE_URL}
            alt="Anandam World Elaganza Homepage"
            fill
            priority
            sizes="(max-width: 768px) 100vw, 100vw"
            style={{ objectFit: 'contain' }}
          />
        </Box>
      </Box>

      <Script
        src={`/askable-ws.js?v=${Date.now()}`}
        data-site-id="anandam-eleganza"
        crossOrigin="anonymous"
        data-widget-type="ws"
        data-api-base-url={typeof window !== 'undefined' ? window.location.origin : 'https://askable.gentic.in'}
        strategy="afterInteractive"
      />
    </>
  );
}

