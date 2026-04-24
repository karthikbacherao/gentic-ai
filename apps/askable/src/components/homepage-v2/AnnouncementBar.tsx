'use client';

import React from 'react';
import NextLink from 'next/link';
import CloseIcon from '@mui/icons-material/Close';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { Box, Chip, IconButton, Link, Stack, Typography, useMediaQuery, useTheme } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { motion, useReducedMotion } from 'framer-motion';

const STORAGE_DISMISS = 'askable-announcement-dismissed';
const STORAGE_OFFER_ENDS = 'askable-announcement-offer-ends-at';

export type AnnouncementBarVariant = 'launch' | 'discount';

export type AnnouncementBarProps = {
  message: string;
  /** Shorter line for small screens; badge is hidden on mobile. */
  messageMobile?: string;
  badgeText: string;
  ctaText: string;
  ctaLink: string;
  variant: AnnouncementBarVariant;
  /** Epoch ms when countdown ends. Discount mode: session 5m window if omitted. Launch: only when provided (with showCountdown). */
  countdownEndsAt?: number;
  showCountdown?: boolean;
  /** Sticky to top of viewport (set false when parent handles sticky stack with navbar). */
  sticky?: boolean;
  /** Persist X-dismiss in sessionStorage. Disable for preview/dev hero iterations. */
  persistDismiss?: boolean;
};

function readSessionDismissed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return sessionStorage.getItem(STORAGE_DISMISS) === '1';
  } catch {
    return false;
  }
}

function resolveDiscountEndMs(propEnd?: number): number {
  if (typeof window === 'undefined') return Date.now() + 5 * 60 * 1000;
  if (propEnd != null && propEnd > Date.now()) return propEnd;
  try {
    const raw = sessionStorage.getItem(STORAGE_OFFER_ENDS);
    if (raw) {
      const parsed = Number(raw);
      if (!Number.isNaN(parsed) && parsed > Date.now()) return parsed;
    }
    const fresh = Date.now() + 5 * 60 * 1000;
    sessionStorage.setItem(STORAGE_OFFER_ENDS, String(fresh));
    return fresh;
  } catch {
    return Date.now() + 5 * 60 * 1000;
  }
}

function formatCountdown(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function shortenMessage(text: string, max = 52): string {
  const t = text.replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  return `${t.slice(0, max - 1)}…`;
}

const BAR_HEIGHT_PX = 44;

export const announcementLaunchPreset: Pick<
  AnnouncementBarProps,
  'variant' | 'message' | 'messageMobile' | 'badgeText' | 'ctaText' | 'ctaLink' | 'showCountdown'
> = {
  variant: 'launch',
  message: '🚀 Just Launched: Askable Voice API is now in public beta.',
  messageMobile: '🚀 Voice API — public beta. Tap to learn more.',
  badgeText: 'NEW',
  ctaText: 'Read announcement',
  ctaLink: '/blog/voice-api-public-beta',
  showCountdown: false,
};

export const announcementDiscountPreset: Pick<
  AnnouncementBarProps,
  'variant' | 'message' | 'messageMobile' | 'badgeText' | 'ctaText' | 'ctaLink' | 'showCountdown'
> = {
  variant: 'discount',
  message: '⚡ Early Bird Special: 30% off usage rates for the first 100 agents.',
  messageMobile: '⚡ Early Bird: 30% off first 100 agents.',
  badgeText: 'OFFER',
  ctaText: 'Claim discount',
  ctaLink: '/pricing',
  showCountdown: true,
};

export default function AnnouncementBar({
  message,
  messageMobile,
  badgeText,
  ctaText,
  ctaLink,
  variant,
  countdownEndsAt,
  showCountdown = true,
  sticky = false,
  persistDismiss = true,
}: AnnouncementBarProps) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'), { defaultMatches: false });
  const reduceMotion = useReducedMotion();

  const [dismissed, setDismissed] = React.useState(false);
  const [hydrated, setHydrated] = React.useState(!persistDismiss);
  const [endMs, setEndMs] = React.useState<number | null>(null);
  const [tick, setTick] = React.useState(0);
  const [ctaHover, setCtaHover] = React.useState(false);

  React.useEffect(() => {
    if (!persistDismiss) return;
    setDismissed(readSessionDismissed());
    setHydrated(true);
  }, [persistDismiss]);

  React.useEffect(() => {
    if (!showCountdown) {
      setEndMs(null);
      return;
    }
    if (variant === 'discount') {
      setEndMs(resolveDiscountEndMs(countdownEndsAt));
      return;
    }
    if (variant === 'launch' && countdownEndsAt != null && countdownEndsAt > Date.now()) {
      setEndMs(countdownEndsAt);
      return;
    }
    setEndMs(null);
  }, [variant, countdownEndsAt, showCountdown]);

  React.useEffect(() => {
    if (endMs == null || dismissed) return;
    const id = window.setInterval(() => setTick((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, [endMs, dismissed]);

  const handleDismiss = () => {
    if (persistDismiss) {
      try {
        sessionStorage.setItem(STORAGE_DISMISS, '1');
      } catch {
        /* ignore */
      }
    }
    setDismissed(true);
  };

  const displayMessage = isMobile ? (messageMobile ?? shortenMessage(message)) : message;

  const countdownLabel = React.useMemo(() => {
    if (endMs == null || !showCountdown) return null;
    return `Offer ends in ${formatCountdown(Math.max(0, Math.floor((endMs - Date.now()) / 1000)))}`;
  }, [endMs, showCountdown, tick]);

  /** Bright lavenders / magentas aligned with hero (#667eea → #764ba2). */
  const gradient =
    variant === 'launch'
      ? 'linear-gradient(112deg, #6366f1 0%, #8b5cf6 36%, #a855f7 68%, #e879f9 100%)'
      : 'linear-gradient(112deg, #7c3aed 0%, #9333ea 38%, #c026d3 72%, #f0abfc 100%)';

  const textColor = 'rgba(255,255,255,0.96)';
  const mutedLine = 'rgba(255,255,255,0.82)';

  if (!hydrated || dismissed) {
    return null;
  }

  const showMobileCountdownRow = Boolean(countdownLabel && isMobile);

  return (
    <motion.div
      initial={reduceMotion ? false : { y: -10 }}
      animate={{ y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.32, ease: [0.22, 1, 0.36, 1] }}
      style={{
        width: '100%',
        zIndex: 45,
        ...(sticky ? { position: 'sticky', top: 0 } : { position: 'relative' }),
      }}
    >
        <Box
          sx={{
            position: 'relative',
            overflow: 'hidden',
            minHeight: BAR_HEIGHT_PX,
            px: { xs: 1, sm: 1.5 },
            py: 0.75,
            display: 'flex',
            alignItems: 'center',
            background: gradient,
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            border: `1px solid ${alpha('#ffffff', 0.28)}`,
            boxShadow: `0 8px 28px ${alpha('#4c1d95', 0.35)}, inset 0 1px 0 ${alpha('#ffffff', 0.35)}`,
            borderRadius: showMobileCountdownRow
              ? { xs: '12px 12px 0 0', sm: '16px 16px 0 0' }
              : { xs: 1.5, sm: 2 },
            width: '100%',
          }}
        >
          {!reduceMotion && (
            <Box
              sx={{
                position: 'absolute',
                inset: 0,
                pointerEvents: 'none',
                overflow: 'hidden',
                zIndex: 0,
              }}
            >
              <motion.div
                style={{
                  position: 'absolute',
                  top: 0,
                  bottom: 0,
                  width: '38%',
                  maxWidth: 280,
                  background: 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.18) 50%, transparent 100%)',
                  filter: 'blur(0.5px)',
                }}
                initial={{ x: '-45%' }}
                animate={{ x: ['-45%', '120%'] }}
                transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut', repeatDelay: 0 }}
              />
            </Box>
          )}

          <Stack
            direction="row"
            alignItems="center"
            spacing={{ xs: 0.75, sm: 1.25 }}
            sx={{
              position: 'relative',
              zIndex: 1,
              width: '100%',
              justifyContent: 'center',
              pr: { xs: 4, sm: 5 },
            }}
          >
            {!isMobile && (
              <Chip
                label={badgeText}
                size="small"
                sx={{
                  height: 22,
                  fontWeight: 700,
                  fontSize: 11,
                  letterSpacing: '0.04em',
                  bgcolor: alpha('#ffffff', 0.18),
                  color: '#fff',
                  border: `1px solid ${alpha('#ffffff', 0.35)}`,
                  flexShrink: 0,
                }}
              />
            )}

            <Typography
              component="span"
              sx={{
                color: textColor,
                fontWeight: 500,
                fontSize: { xs: 13, sm: 14 },
                lineHeight: 1.35,
                flex: 1,
                minWidth: 0,
                textAlign: { xs: 'left', sm: 'center' },
                px: { xs: 0, sm: 1 },
                display: { xs: '-webkit-box', sm: 'block' },
                WebkitLineClamp: { xs: 2, sm: 'unset' } as any,
                WebkitBoxOrient: 'vertical' as any,
                overflow: 'hidden',
              }}
            >
              {displayMessage}
            </Typography>

            {countdownLabel && (
              <Typography
                component="span"
                sx={{
                  display: { xs: 'none', md: 'inline' },
                  color: mutedLine,
                  fontWeight: 600,
                  fontSize: 13,
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {countdownLabel}
              </Typography>
            )}

            <Link
              component={NextLink as any}
              href={ctaLink}
              underline="none"
              onMouseEnter={() => setCtaHover(true)}
              onMouseLeave={() => setCtaHover(false)}
              sx={{
                flexShrink: 0,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0.35,
                color: '#fff',
                fontWeight: 600,
                fontSize: { xs: 13, sm: 14 },
                whiteSpace: 'nowrap',
                '&:hover': { color: alpha('#fff', 0.92) },
              }}
            >
              {ctaText}
              <motion.span
                animate={{ x: reduceMotion ? 0 : ctaHover ? 5 : 0 }}
                transition={{ type: 'spring', stiffness: 420, damping: 26 }}
                style={{ display: 'inline-flex', alignItems: 'center' }}
              >
                <ArrowForwardIcon sx={{ fontSize: 18 }} />
              </motion.span>
            </Link>
          </Stack>

          <IconButton
            aria-label="Dismiss announcement"
            size="small"
            onClick={handleDismiss}
            sx={{
              position: 'absolute',
              right: { xs: 4, sm: 12 },
              top: '50%',
              transform: 'translateY(-50%)',
              zIndex: 2,
              color: alpha('#fff', 0.85),
              '&:hover': { color: '#fff', bgcolor: alpha('#fff', 0.12) },
            }}
          >
            <CloseIcon sx={{ fontSize: 18 }} />
          </IconButton>
        </Box>

        {showMobileCountdownRow && (
          <Box
            sx={{
              display: { xs: 'flex', md: 'none' },
              justifyContent: 'center',
              alignItems: 'center',
              minHeight: 28,
              px: 1,
              background: alpha('#ffffff', 0.14),
              borderBottom: `1px solid ${alpha('#ffffff', 0.2)}`,
              backdropFilter: 'blur(8px)',
              borderRadius: { xs: '0 0 12px 12px', sm: '0 0 16px 16px' },
              width: '100%',
            }}
          >
            <Typography
              sx={{
                color: mutedLine,
                fontWeight: 600,
                fontSize: 12,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {countdownLabel}
            </Typography>
          </Box>
        )}
    </motion.div>
  );
}
