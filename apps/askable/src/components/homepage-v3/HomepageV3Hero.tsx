'use client';

import React from 'react';
import NextLink from 'next/link';
import { Box, Button, Container, Stack, Typography } from '@mui/material';
import { alpha, keyframes } from '@mui/material/styles';
import { motion } from 'framer-motion';

type HeroContent = typeof import('@/cms/askable-homepage-v3').askableHomepageV3Hero;

const meshDrift = keyframes`
  0% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
  100% { background-position: 0% 50%; }
`;

const marquee = keyframes`
  0% { transform: translateX(0); }
  100% { transform: translateX(-50%); }
`;

function LogoSoc2Type2() {
  return (
    <svg width={132} height={40} viewBox="0 0 132 40" aria-hidden>
      <rect x={1} y={1} width={38} height={38} rx={8} fill="none" stroke="#9ca3af" strokeWidth={1.5} />
      <path d="M12 20 L19 27 L30 14" fill="none" stroke="#9ca3af" strokeWidth={2} strokeLinecap="round" />
      <text x={46} y={25} fill="#9ca3af" fontSize={11} fontFamily="system-ui, sans-serif" fontWeight={600}>
        SOC 2 Type II
      </text>
    </svg>
  );
}

function LogoIso27001() {
  return (
    <svg width={128} height={40} viewBox="0 0 128 40" aria-hidden>
      <circle cx={20} cy={20} r={16} fill="none" stroke="#9ca3af" strokeWidth={1.5} />
      <text x={11} y={24} fill="#9ca3af" fontSize={9} fontFamily="ui-monospace, monospace" fontWeight={700}>
        ISO
      </text>
      <text x={44} y={25} fill="#9ca3af" fontSize={11} fontFamily="system-ui, sans-serif" fontWeight={600}>
        27001
      </text>
    </svg>
  );
}

function LogoPartner({ label }: { label: string }) {
  return (
    <svg width={112} height={40} viewBox="0 0 112 40" aria-hidden>
      <rect x={2} y={8} width={28} height={24} rx={4} fill="#d1d5db" />
      <rect x={8} y={14} width={16} height={4} rx={1} fill="#6b7280" />
      <text x={38} y={25} fill="#9ca3af" fontSize={11} fontFamily="system-ui, sans-serif" fontWeight={600}>
        {label}
      </text>
    </svg>
  );
}

export type HomepageV3HeroProps = {
  content: HeroContent;
};

export default function HomepageV3Hero({ content }: HomepageV3HeroProps) {
  const headline = content.headline;
  if (process.env.NODE_ENV === 'development' && headline.length > 44) {
    // eslint-disable-next-line no-console -- guardrail for marketing spec
    console.warn(`HomepageV3Hero: headline is ${headline.length} chars (max 44).`);
  }

  const trustRow = (
    <Stack direction="row" spacing={5} alignItems="center" sx={{ flexShrink: 0, pr: 5 }}>
      {content.trustMarquee.items.map((item) => {
        if (item.id === 'soc2') return <LogoSoc2Type2 key={item.id} />;
        if (item.id === 'iso27001') return <LogoIso27001 key={item.id} />;
        return <LogoPartner key={item.id} label={item.label} />;
      })}
    </Stack>
  );

  return (
    <Box
      component="section"
      sx={(theme) => ({
        pt: { xs: 4, md: 6 },
        pb: { xs: 3, md: 4 },
        bgcolor: theme.palette.mode === 'dark' ? 'grey.950' : 'grey.50',
        borderBottom: `1px solid ${alpha(theme.palette.divider, 0.9)}`,
      })}
    >
      <Container maxWidth="lg">
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          spacing={{ xs: 4, md: 6 }}
          alignItems="stretch"
        >
          <Stack spacing={2.5} sx={{ flex: 1, minWidth: 0, justifyContent: 'center' }}>
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            >
              <Typography
                variant="h1"
                sx={{
                  fontWeight: 800,
                  letterSpacing: '-0.03em',
                  lineHeight: 1.08,
                  fontSize: { xs: '2rem', sm: '2.5rem', md: '2.75rem' },
                  color: 'text.primary',
                }}
              >
                {headline}
              </Typography>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            >
              <Typography
                variant="h5"
                component="p"
                sx={{
                  fontWeight: 400,
                  color: 'text.secondary',
                  lineHeight: 1.5,
                  fontSize: { xs: '1.05rem', md: '1.2rem' },
                  maxWidth: 560,
                }}
              >
                {content.subheadline}
              </Typography>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
            >
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ pt: 0.5 }}>
                <Button
                  component={NextLink}
                  href={content.ctaPrimaryHref}
                  variant="contained"
                  size="large"
                  sx={{
                    textTransform: 'none',
                    fontWeight: 800,
                    px: 3,
                    py: 1.25,
                    borderRadius: 2,
                    boxShadow: (t) => `0 10px 28px ${alpha(t.palette.primary.main, 0.35)}`,
                  }}
                >
                  {content.ctaPrimaryLabel}
                </Button>
                <Button
                  component={NextLink}
                  href={content.ctaSecondaryHref}
                  variant="outlined"
                  size="large"
                  sx={{ textTransform: 'none', fontWeight: 700, px: 3, py: 1.25, borderRadius: 2 }}
                >
                  {content.ctaSecondaryLabel}
                </Button>
              </Stack>
            </motion.div>
          </Stack>

          <Box
            sx={{
              flex: 1,
              minHeight: { xs: 240, md: 320 },
              borderRadius: 4,
              position: 'relative',
              overflow: 'hidden',
              border: (theme) => `1px solid ${alpha(theme.palette.divider, 0.8)}`,
              background:
                'radial-gradient(120% 80% at 20% 20%, rgba(99,102,241,0.35), transparent 55%), radial-gradient(100% 90% at 80% 30%, rgba(34,211,238,0.28), transparent 50%), radial-gradient(80% 80% at 50% 90%, rgba(168,85,247,0.22), transparent 45%)',
              backgroundColor: '#0b1020',
              backgroundSize: '200% 200%',
              animation: `${meshDrift} 18s ease-in-out infinite`,
              boxShadow: (theme) =>
                `inset 0 0 80px ${alpha(theme.palette.common.black, 0.35)}, 0 24px 60px ${alpha(
                  theme.palette.primary.main,
                  0.12,
                )}`,
            }}
          >
            <Box
              sx={{
                position: 'absolute',
                inset: 0,
                background:
                  'repeating-linear-gradient(125deg, rgba(255,255,255,0.03) 0 1px, transparent 1px 14px), repeating-linear-gradient(-35deg, rgba(255,255,255,0.02) 0 1px, transparent 1px 18px)',
                opacity: 0.9,
              }}
            />
            <Box
              sx={{
                position: 'absolute',
                inset: '18%',
                borderRadius: '50%',
                filter: 'blur(40px)',
                background: 'radial-gradient(circle, rgba(34,211,238,0.45) 0%, transparent 70%)',
                opacity: 0.75,
              }}
            />
            <Typography
              variant="overline"
              sx={{
                position: 'absolute',
                bottom: 20,
                left: 24,
                right: 24,
                color: alpha('#fff', 0.55),
                letterSpacing: 0.2,
                fontWeight: 700,
              }}
            >
              Agentic voice mesh · preview
            </Typography>
          </Box>
        </Stack>
      </Container>

      <Box
        sx={{
          mt: { xs: 4, md: 5 },
          pt: 2,
          borderTop: (theme) => `1px solid ${alpha(theme.palette.divider, 0.6)}`,
          overflow: 'hidden',
          maskImage: 'linear-gradient(90deg, transparent 0%, #000 6%, #000 94%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(90deg, transparent 0%, #000 6%, #000 94%, transparent 100%)',
        }}
      >
        <Box
          sx={{
            display: 'flex',
            width: 'max-content',
            animation: `${marquee} 42s linear infinite`,
            opacity: 0.85,
            '&:hover': { animationPlayState: 'paused' },
          }}
        >
          {trustRow}
          {trustRow}
        </Box>
      </Box>
    </Box>
  );
}
