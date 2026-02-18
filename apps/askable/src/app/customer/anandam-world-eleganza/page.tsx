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
          overflowX: 'hidden',
        }}
      >
        <Box
          sx={{
            position: 'relative',
            width: '100%',
            minHeight: '100vh',
          }}
        >
          <Image
            src={IMAGE_URL}
            alt="Anandam World Elaganza Homepage"
            width={1920}
            height={1080}
            priority
            sizes="100vw"
            style={{
              width: '100%',
              height: 'auto',
              display: 'block',
            }}
          />
        </Box>
      </Box>

      <Script
        src={`/versions/v0.1.2/askable-ws.js?v=${Date.now()}`}
        data-site-id="anandam-eleganza"
        crossOrigin="anonymous"
        data-widget-type="ws"
        data-api-base-url={typeof window !== 'undefined' ? window.location.origin : 'https://askable.gentic.in'}
        strategy="afterInteractive"
      />
    </>
  );
}

