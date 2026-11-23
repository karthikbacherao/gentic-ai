'use client';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { starterIds, starterMarketingChrome } from '@/cms/starter';
import { resolveMarketingAuthHref } from '@/lib/marketing/auth-href';
import type { HomepageSection } from '@/lib/marketing/homepage-types';
import { HeroVisual } from './HeroVisual';
import { MARKETING_HERO_GRADIENT } from './marketing-gradient';
import { SectionShell } from './sectionShell';

type Props = {
  productName: string;
  sections: HomepageSection[];
  /** Seed string for the hero visual (product name + pitch). */
  visualSeed: string;
};

function Bullets({ items, inverse = false }: { items?: string[]; inverse?: boolean }) {
  if (!items?.length) return null;
  return (
    <Stack component="ul" spacing={1.25} sx={{ m: 0, pl: 2.25 }}>
      {items.map((item) => (
        <Typography
          key={item}
          component="li"
          color={inverse ? 'rgba(226,232,240,0.92)' : 'text.secondary'}
        >
          {item}
        </Typography>
      ))}
    </Stack>
  );
}

function FeatureGrid({ items }: { items: string[] }) {
  return (
    <Box
      sx={{
        display: 'grid',
        gap: 2,
        gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' },
        pt: 1,
      }}
    >
      {items.map((item) => (
        <Box
          key={item}
          sx={{
            p: 2.5,
            borderRadius: 2,
            border: '1px solid',
            borderColor: 'divider',
            bgcolor: 'background.paper',
          }}
        >
          <Typography color="text.secondary">{item}</Typography>
        </Box>
      ))}
    </Box>
  );
}

function HeroSection({
  section,
  productName,
  visualSeed,
}: {
  section: HomepageSection;
  productName: string;
  visualSeed: string;
}) {
  const ctaHref = resolveMarketingAuthHref(
    section.ctaHrefHint || starterMarketingChrome.primaryCtaHref,
  );
  const ctaLabel = section.ctaLabel || starterMarketingChrome.primaryCtaLabel;

  return (
    <Box
      id={section.id}
      component="section"
      sx={{
        position: 'relative',
        overflow: 'hidden',
        borderBottom: '1px solid',
        borderColor: 'rgba(148, 163, 184, 0.35)',
        background: MARKETING_HERO_GRADIENT,
        '&::before': {
          content: '""',
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse 65% 75% at 88% 18%, rgba(165, 243, 252, 0.55), transparent 58%)',
          pointerEvents: 'none',
        },
      }}
    >
      <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 1, py: { xs: 6, md: 9 } }}>
        <Box
          sx={{
            display: 'grid',
            gap: { xs: 4, md: 6 },
            gridTemplateColumns: { xs: '1fr', md: '1.05fr 0.95fr' },
            alignItems: 'center',
          }}
        >
          <Stack spacing={2.5}>
            <Typography variant="overline" sx={{ color: '#0369a1', fontWeight: 650 }}>
              {productName}
            </Typography>
            <Typography
              id={starterIds.marketing.title}
              component="h1"
              variant="h1"
              sx={{
                fontSize: { xs: '2.35rem', md: '3.35rem' },
                fontWeight: 800,
                letterSpacing: '-0.04em',
                lineHeight: 1.05,
                maxWidth: 640,
                color: '#0f172a',
              }}
            >
              {section.headline || productName}
            </Typography>
            {section.body ? (
              <Typography
                variant="h6"
                sx={{
                  fontWeight: 430,
                  maxWidth: 560,
                  lineHeight: 1.45,
                  color: '#475569',
                }}
              >
                {section.body}
              </Typography>
            ) : null}
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} pt={0.5}>
              <Button href={ctaHref} variant="contained" size="large" color="primary">
                {ctaLabel}
              </Button>
            </Stack>
          </Stack>
          <Box
            sx={{
              borderRadius: 3,
              overflow: 'hidden',
              border: '1px solid',
              borderColor: 'rgba(148, 163, 184, 0.35)',
              bgcolor: '#ffffff',
              boxShadow: '0 20px 50px rgba(15, 23, 42, 0.12)',
            }}
          >
            <HeroVisual seed={visualSeed} caption={productName} />
          </Box>
        </Box>
      </Container>
    </Box>
  );
}

function FinalCtaSection({ section }: { section: HomepageSection }) {
  const href = resolveMarketingAuthHref(
    section.ctaHrefHint || starterMarketingChrome.primaryCtaHref,
  );
  const label = section.ctaLabel || starterMarketingChrome.primaryCtaLabel;

  return (
    <SectionShell id={section.id} eyebrow="Next step" title={section.headline} tone="inverse">
      {section.body ? (
        <Typography sx={{ color: 'rgba(226,232,240,0.9)', maxWidth: 560 }}>
          {section.body}
        </Typography>
      ) : null}
      <Box pt={1}>
        <Button href={href} variant="contained" size="large" color="secondary">
          {label}
        </Button>
      </Box>
    </SectionShell>
  );
}

/**
 * Maps LaunchOS homepage section kinds to layout templates.
 * Agents should reuse these rather than inventing one-off layouts.
 */
export function MarketingSections({ productName, sections, visualSeed }: Props) {
  const hero = sections.find((s) => s.kind === 'hero');
  const rest = sections.filter((s) => s.kind !== 'hero');

  return (
    <>
      {hero ? (
        <HeroSection section={hero} productName={productName} visualSeed={visualSeed} />
      ) : null}

      {rest.map((section, index) => {
        const tone = index % 2 === 1 ? 'muted' : 'default';
        if (section.kind === 'final_cta') {
          return <FinalCtaSection key={section.id} section={section} />;
        }
        if (section.kind === 'features') {
          return (
            <SectionShell
              key={section.id}
              id={section.id}
              eyebrow="Product"
              title={section.headline}
              tone={tone}
            >
              {section.body ? <Typography color="text.secondary">{section.body}</Typography> : null}
              {section.bullets?.length ? <FeatureGrid items={section.bullets} /> : null}
            </SectionShell>
          );
        }
        if (section.kind === 'faq') {
          return (
            <SectionShell key={section.id} id={section.id} eyebrow="FAQ" title={section.headline} tone={tone}>
              {section.body ? <Typography color="text.secondary">{section.body}</Typography> : null}
              <Bullets items={section.bullets} />
            </SectionShell>
          );
        }
        const eyebrow =
          section.kind === 'problem'
            ? 'Problem'
            : section.kind === 'solution'
              ? 'Solution'
              : section.kind === 'proof'
                ? 'Proof'
                : section.kind === 'audience'
                  ? 'Who it is for'
                  : section.kind === 'onboarding'
                    ? 'Getting started'
                    : 'Overview';
        return (
          <SectionShell
            key={section.id}
            id={section.id}
            eyebrow={eyebrow}
            title={section.headline}
            tone={tone}
          >
            {section.body ? (
              <Typography color="text.secondary" sx={{ maxWidth: 680 }}>
                {section.body}
              </Typography>
            ) : null}
            <Bullets items={section.bullets} />
            {section.ctaLabel && section.ctaHrefHint ? (
              <Box pt={0.5}>
                <Button href={resolveMarketingAuthHref(section.ctaHrefHint)} variant="outlined">
                  {section.ctaLabel}
                </Button>
              </Box>
            ) : null}
          </SectionShell>
        );
      })}
    </>
  );
}
