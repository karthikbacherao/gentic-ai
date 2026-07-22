'use client';

import React from 'react';
import NextLink from 'next/link';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  AppBar,
  Box,
  Button,
  ClickAwayListener,
  Container,
  Divider,
  Drawer,
  IconButton,
  Stack,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CloseIcon from '@mui/icons-material/Close';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import MenuIcon from '@mui/icons-material/Menu';
import { alpha } from '@mui/material/styles';
import { AnimatePresence, motion } from 'framer-motion';
import { askableHomepageV2Links } from '@/cms/askable-homepage-v2';
import { trackBookDemoClick } from '@/lib/utils/analytics';
import {
  Activity,
  BookOpen,
  Building2,
  Calendar,
  Code2,
  FileCode2,
  Github,
  Globe,
  Headphones,
  Landmark,
  Layers,
  Map,
  MapPin,
  Megaphone,
  MessageSquare,
  Newspaper,
  Phone,
  Plane,
  Shield,
  ShieldCheck,
  ShoppingBag,
  UserSearch,
} from 'lucide-react';

type MegaItem = {
  title: string;
  description: string;
  href: string;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
};

type MegaSection = {
  sectionTitle: string;
  items: MegaItem[];
  /** Desktop mega: multi-column link grid for dense lists. */
  itemColumns?: 2 | 3;
  /** Light panel + border to separate this block (e.g. agent roles vs types). */
  emphasis?: 'mutedPanel';
};

type MegaGroupBase = {
  label: string;
  introTitle: string;
  introDescription: string;
};

type MegaGroup =
  | (MegaGroupBase & { layout: 'grid'; items: MegaItem[] })
  | (MegaGroupBase & { layout: 'sections'; sections: MegaSection[]; footerCta?: { label: string; href: string } });

const TOP_NAV_ITEMS = ['Product', 'Solutions', 'Pricing', 'Integrations', 'Resources', 'Contact Us'] as const;

const NAV_LINKS: Partial<Record<(typeof TOP_NAV_ITEMS)[number], string>> = {
  Pricing: askableHomepageV2Links.navbar.navLinks.Pricing,
  Integrations: askableHomepageV2Links.navbar.navLinks.Integrations,
  'Contact Us': askableHomepageV2Links.navbar.navLinks['Contact Us'],
};

const CTA_TRY_DEMO_HREF = askableHomepageV2Links.navbar.ctas.tryDemo;
const CTA_BOOK_FOUNDER_HREF = askableHomepageV2Links.navbar.ctas.bookFounderDemo;

const navPillSx = {
  textTransform: 'none' as const,
  color: 'common.white',
  fontWeight: 600,
  px: 1.25,
  py: 0.75,
  borderRadius: 1,
  transition: 'background-color 0.18s ease, color 0.18s ease',
  bgcolor: 'transparent',
  '&:hover': {
    bgcolor: alpha('#ffffff', 0.14),
  },
};

const MEGA_GROUPS = {
  Product: {
    layout: 'sections' as const,
    label: 'Product',
    introTitle: 'Askable agents',
    introDescription:
      'Purpose-built AI agents for your website and your phone lines—one platform to launch, measure, and iterate on every conversation.',
    footerCta: { label: 'Explore More Agents', href: askableHomepageV2Links.navbar.product.exploreMoreAgents },
    sections: [
      {
        sectionTitle: 'Supported agent types',
        items: [
          {
            title: 'Website agents',
            description:
              'Embeddable assistants and widgets that greet visitors, answer FAQs, qualify intent, and hand off to your team without leaving your site.',
            href: askableHomepageV2Links.navbar.product.websiteAgents,
            icon: Globe,
          },
          {
            title: 'Telephony agents',
            description:
              'Inbound and outbound voice on PSTN and SIP—natural turn-taking, warm transfers, disposition notes, and CRM updates after every call.',
            href: askableHomepageV2Links.navbar.product.telephonyAgents,
            icon: Phone,
          },
        ],
      },
      {
        sectionTitle: 'Popular agent roles',
        itemColumns: 3,
        emphasis: 'mutedPanel',
    items: [
          {
            title: '24/7 Receptionist',
            description: 'Answer every ring, capture caller intent, and route or escalate with full context.',
            href: askableHomepageV2Links.navbar.product.receptionistAgent,
            icon: Headphones,
          },
          {
            title: 'Lead Qualification Agent',
            description: 'Score inbound leads, collect firmographics, and book the right next step automatically.',
            href: askableHomepageV2Links.navbar.product.leadQualificationAgent,
            icon: UserSearch,
          },
          {
            title: 'Meeting Scheduling Agent',
            description: 'Resolve calendar conflicts, send confirmations, and reduce no-shows with reminders.',
            href: askableHomepageV2Links.navbar.product.meetingSchedulingAgent,
            icon: Calendar,
          },
          {
            title: 'Site Visit Booking',
            description: 'Coordinate tours or field visits, reminders, and rep handoffs in one flow.',
            href: askableHomepageV2Links.navbar.product.siteVisitBookingAgent,
            icon: MapPin,
          },
          {
            title: 'Customer Support Agent',
            description: 'Deflect tier-1 questions with grounded answers and structured workflows.',
            href: askableHomepageV2Links.navbar.product.customerSupportAgent,
            icon: MessageSquare,
          },
        ],
      },
    ] satisfies MegaSection[],
  },
  Solutions: {
    layout: 'grid' as const,
    label: 'Solutions',
    introTitle: 'Vertical AI',
    introDescription:
      'Industry-ready playbooks tuned for regulated language, SLAs, and the workflows your teams already run—so agents sound credible on day one.',
    items: [
      {
        title: 'BFSI',
        description:
          'KYC-friendly intake, policy explanations, and secure capture of balances or documents—with audit trails, consent logging, and human handoff for sensitive advice.',
        href: askableHomepageV2Links.navbar.solutions.bfsi,
        icon: Landmark,
      },
      {
        title: 'E-commerce',
        description:
          'Order tracking, returns, and exchanges (WISMO) plus sizing and fit guidance—synced to your OMS and carriers so customers get accurate ETAs without ticket backlogs.',
        href: askableHomepageV2Links.navbar.solutions.ecommerce,
        icon: ShoppingBag,
      },
      {
        title: 'Real estate',
        description:
          'Instant lead response, budget and neighborhood qualification, and tour scheduling with calendar holds—so agents spend time closing, not chasing voicemail.',
        href: askableHomepageV2Links.navbar.solutions.realEstate,
        icon: Building2,
      },
      {
        title: 'Travel',
        description:
          'Disruption handling, rebooking, seat or room changes, and itinerary FAQs across time zones—with clear escalation paths when policies or fees need a human.',
        href: askableHomepageV2Links.navbar.solutions.travel,
        icon: Plane,
      },
    ],
  },
  Resources: {
    layout: 'sections' as const,
    label: 'Resources',
    introTitle: 'Learning center',
    introDescription: 'Docs, product stories, security posture, and developer tools in one place.',
    sections: [
      {
        sectionTitle: 'Docs',
        items: [
          { title: 'Documentation', description: 'Get started and integrate Askable end to end.', href: askableHomepageV2Links.navbar.resources.documentation, icon: BookOpen },
          { title: 'API reference', description: 'Endpoints, auth, and request/response schemas.', href: askableHomepageV2Links.navbar.resources.apiReference, icon: FileCode2 },
          { title: 'Guides', description: 'Step-by-step playbooks for common deployments.', href: askableHomepageV2Links.navbar.resources.guides, icon: Layers },
        ],
      },
      {
        sectionTitle: 'Blog',
        items: [
          { title: 'Blog', description: 'Product updates, voice AI research, and customer stories.', href: askableHomepageV2Links.navbar.resources.blog, icon: Newspaper },
          { title: 'Changelog', description: 'What shipped, when, and how it affects your stack.', href: askableHomepageV2Links.navbar.resources.changelog, icon: Megaphone },
          {
            title: 'Multi-Agent Workflows',
            description: 'See how RX, CS, and LQ agents collaborate end to end.',
            href: askableHomepageV2Links.navbar.resources.multiAgentWorkflows,
            icon: Layers,
          },
          {
            title: 'Document Champion',
            description: 'Turn PDFs and DOCX into grounded voice AI experiences.',
            href: askableHomepageV2Links.navbar.resources.documentChampion,
            icon: FileCode2,
          },
        ],
      },
      {
        sectionTitle: 'Security Roadmap',
        items: [
          { title: 'Security', description: 'Controls, audits, and data handling practices.', href: askableHomepageV2Links.navbar.resources.security, icon: Shield },
          { title: 'Roadmap', description: 'Upcoming capabilities and platform investments.', href: askableHomepageV2Links.navbar.resources.roadmap, icon: Map },
          { title: 'Trust & compliance', description: 'Certifications, DPA, and subprocessors.', href: askableHomepageV2Links.navbar.resources.trust, icon: ShieldCheck },
        ],
      },
      {
        sectionTitle: 'Developers',
    items: [
          { title: 'Developer hub', description: 'SDKs, samples, and integration patterns.', href: askableHomepageV2Links.navbar.resources.developerHub, icon: Code2 },
          { title: 'Open source', description: 'Libraries and examples on GitHub.', href: askableHomepageV2Links.navbar.resources.openSource, icon: Github },
          { title: 'API status', description: 'Live availability and incident history.', href: askableHomepageV2Links.navbar.resources.apiStatus, icon: Activity },
        ],
      },
    ] satisfies MegaSection[],
    footerCta: undefined,
  },
} satisfies Record<string, MegaGroup>;

type MegaGroupKey = keyof typeof MEGA_GROUPS;

function isMegaItem(label: string): label is MegaGroupKey {
  return label in MEGA_GROUPS;
}

function MegaMenuDesktopSectionBlock({
  section,
  inGrid,
  onLinkClick,
}: {
  section: MegaSection;
  /** When false (Product), sections stack full-width; when true (Resources), sections sit in the 4-column mega grid. */
  inGrid: boolean;
  onLinkClick: () => void;
}) {
  const mc = section.itemColumns;
  const muted = section.emphasis === 'mutedPanel';
  const compact = mc === 2 || mc === 3;

  const itemNodes = section.items.map((item) => {
    const Icon = item.icon;
    const external = item.href.startsWith('http');
    return (
      <Button
        key={`${section.sectionTitle}-${item.title}`}
        component={NextLink as any}
        href={item.href}
        {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        onClick={onLinkClick}
        sx={{
          textTransform: 'none',
          justifyContent: 'flex-start',
          alignItems: 'flex-start',
          p: compact ? (mc === 3 ? 0.85 : 0.9) : 1.1,
          borderRadius: 1.5,
          color: 'inherit',
          minWidth: 0,
          transition: 'transform 0.18s ease, background-color 0.18s ease',
          '&:hover': {
            bgcolor: alpha('#0ea5e9', muted ? 0.12 : 0.08),
            transform: 'translateX(4px)',
          },
        }}
      >
        <Stack direction="row" spacing={1} alignItems="flex-start" sx={{ textAlign: 'left', minWidth: 0 }}>
          <Box sx={{ color: '#06b6d4', mt: 0.15, flexShrink: 0 }}>
            <Icon size={mc === 3 ? 15 : compact ? 16 : 17} strokeWidth={2} />
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Typography
              sx={{
                fontWeight: 600,
                color: '#0f172a',
                lineHeight: 1.25,
                fontSize: compact ? (mc === 3 ? '0.84rem' : '0.9rem') : undefined,
              }}
            >
              {item.title}
            </Typography>
            <Typography
              sx={{
                mt: 0.3,
                color: alpha('#0f172a', 0.58),
                fontSize: compact ? (mc === 3 ? '0.72rem' : '0.76rem') : '0.82rem',
                lineHeight: 1.38,
              }}
            >
              {item.description}
            </Typography>
          </Box>
        </Stack>
      </Button>
    );
  });

  const outerSx = {
    ...(inGrid && mc === 2 ? { gridColumn: { lg: 'span 2' } } : {}),
    ...(inGrid && mc === 3 ? { gridColumn: { lg: 'span 3' } } : {}),
    ...(muted
      ? {
          bgcolor: alpha('#f1f5f9', 0.98),
          border: '1px solid',
          borderColor: alpha('#cbd5e1', 0.85),
          borderRadius: 2,
          p: 2,
          boxShadow: `inset 0 1px 0 ${alpha('#ffffff', 0.95)}`,
        }
      : {}),
  };

  const itemsGrid =
    mc === 3 ? (
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          gap: 1,
          columnGap: 1.35,
          alignItems: 'start',
          mt: 0.25,
        }}
      >
        {itemNodes}
      </Box>
    ) : mc === 2 ? (
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(2, minmax(0, 1fr))' },
          gap: { xs: 0.75, sm: 1 },
          columnGap: { sm: 1.25 },
          alignItems: 'start',
          mt: 0.25,
        }}
      >
        {itemNodes}
      </Box>
    ) : (
      <Stack spacing={0.5} sx={{ mt: 0.25 }}>
        {itemNodes}
      </Stack>
    );

  return (
    <Box sx={outerSx}>
      <Typography
        variant="overline"
        sx={{ display: 'block', color: alpha('#0f172a', muted ? 0.5 : 0.55), fontWeight: 700, letterSpacing: '0.06em', mb: 1 }}
      >
        {section.sectionTitle}
      </Typography>
      {itemsGrid}
    </Box>
  );
}

export default function MegaMenuNavbar() {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'), { defaultMatches: true });

  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [mobileMegaExpanded, setMobileMegaExpanded] = React.useState<MegaGroupKey | false>(false);
  const [hoveredKey, setHoveredKey] = React.useState<MegaGroupKey | null>(null);
  const [lockedKey, setLockedKey] = React.useState<MegaGroupKey | null>(null);
  const closeTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const openKey = lockedKey ?? hoveredKey;

  const clearCloseTimer = React.useCallback(() => {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  }, []);

  const scheduleHoverClose = React.useCallback(() => {
    clearCloseTimer();
    closeTimer.current = setTimeout(() => {
      if (!lockedKey) setHoveredKey(null);
    }, 200);
  }, [clearCloseTimer, lockedKey]);

  React.useEffect(() => () => clearCloseTimer(), [clearCloseTimer]);

  React.useEffect(() => {
    if (!isDesktop) {
      setHoveredKey(null);
      setLockedKey(null);
    }
  }, [isDesktop]);

  React.useEffect(() => {
    if (!mobileOpen) setMobileMegaExpanded(false);
  }, [mobileOpen]);

  const handleMegaClick = (key: MegaGroupKey) => {
    if (lockedKey === key) {
      setLockedKey(null);
      setHoveredKey(null);
      return;
    }
    clearCloseTimer();
    setLockedKey(key);
    setHoveredKey(key);
  };

  const closeAll = () => {
    clearCloseTimer();
    setHoveredKey(null);
    setLockedKey(null);
  };

  const activeGroup = openKey ? MEGA_GROUPS[openKey] : null;

  return (
    <ClickAwayListener onClickAway={closeAll}>
      <Box sx={{ position: 'relative', zIndex: 30 }}>
        <AppBar
          position="sticky"
          elevation={0}
          color="transparent"
          sx={{
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            borderBottom: '1px solid',
            borderColor: alpha('#ffffff', 0.22),
          }}
          onMouseEnter={clearCloseTimer}
          onMouseLeave={scheduleHoverClose}
        >
          <Container maxWidth="lg">
            <Stack direction="row" alignItems="center" sx={{ minHeight: 72, gap: 1.25 }}>
              {!isDesktop && (
                <IconButton aria-label="Open menu" onClick={() => setMobileOpen(true)} sx={{ color: 'common.white' }}>
                  <MenuIcon />
                </IconButton>
              )}

              <Typography
                component={NextLink as any}
                href={askableHomepageV2Links.navbar.brandHref}
                sx={{ textDecoration: 'none', color: 'common.white' }}
              >
                <Stack spacing={0.1}>
                  <Typography sx={{ fontSize: 22, fontWeight: 800, lineHeight: 1 }}>
                    {askableHomepageV2Links.branding.name}
                  </Typography>
                  <Typography
                    sx={{
                      fontSize: 11.5,
                      fontWeight: 600,
                      lineHeight: 1.1,
                      opacity: 0.92,
                      textAlign: 'right',
                      alignSelf: 'flex-end',
                    }}
                  >
                    {askableHomepageV2Links.branding.subscript}
                  </Typography>
                </Stack>
              </Typography>

              {isDesktop && (
                <Stack direction="row" spacing={0.25} sx={{ ml: 2, flex: 1 }}>
                  {TOP_NAV_ITEMS.map((item) => {
                    const mega = isMegaItem(item);
                    return (
                      <Button
                        key={item}
                        onMouseEnter={() => {
                          clearCloseTimer();
                          if (mega) {
                            setHoveredKey(item);
                          } else {
                            setHoveredKey(null);
                            setLockedKey(null);
                          }
                        }}
                        onClick={() => (mega ? handleMegaClick(item) : closeAll())}
                        component={mega ? 'button' : (NextLink as any)}
                        href={mega ? undefined : NAV_LINKS[item] ?? '#'}
                        sx={{
                          ...navPillSx,
                          bgcolor: openKey === item ? alpha('#ffffff', 0.18) : 'transparent',
                          '&:hover': {
                            bgcolor: openKey === item ? alpha('#ffffff', 0.22) : alpha('#ffffff', 0.14),
                          },
                        }}
                      >
                        {item}
                      </Button>
                    );
                  })}
                </Stack>
              )}

                {isDesktop && (
                <Stack direction="row" spacing={1} alignItems="center" sx={{ ml: 'auto', flexShrink: 0 }}>
                  <Button
                    component={NextLink as any}
                    href={CTA_TRY_DEMO_HREF}
                    variant="contained"
                    size="medium"
                    sx={{
                      textTransform: 'none',
                      fontWeight: 700,
                      px: 2,
                      boxShadow: `0 4px 14px ${alpha('#0ea5e9', 0.35)}`,
                    }}
                  >
                    Try Demo
                  </Button>
                  <Button
                    component={NextLink as any}
                    href={CTA_BOOK_FOUNDER_HREF}
                    variant="outlined"
                    size="medium"
                    onClick={() => trackBookDemoClick('navbar')}
                    sx={{
                      textTransform: 'none',
                      fontWeight: 700,
                      px: 2,
                      color: 'common.white',
                      borderColor: alpha('#ffffff', 0.55),
                      '&:hover': {
                        borderColor: 'common.white',
                        bgcolor: alpha('#ffffff', 0.1),
                      },
                    }}
                  >
                    Book Founder Demo
                  </Button>
                </Stack>
                )}
              {!isDesktop && (
                <Stack direction="row" spacing={0.75} alignItems="center" sx={{ ml: 'auto' }}>
                <Button
                  component={NextLink as any}
                    href={CTA_TRY_DEMO_HREF}
                  variant="contained"
                    size="small"
                    sx={{ textTransform: 'none', fontWeight: 700, whiteSpace: 'nowrap' }}
                  >
                    Try Demo
                  </Button>
                  <Button
                    component={NextLink as any}
                    href={CTA_BOOK_FOUNDER_HREF}
                    variant="outlined"
                    size="small"
                    onClick={() => trackBookDemoClick('navbar')}
                    sx={{
                      textTransform: 'none',
                      fontWeight: 700,
                      color: 'common.white',
                      borderColor: alpha('#ffffff', 0.55),
                      whiteSpace: 'nowrap',
                      px: 1.25,
                      '&:hover': { borderColor: 'common.white', bgcolor: alpha('#ffffff', 0.1) },
                    }}
                  >
                    Book Founder Demo
                  </Button>
              </Stack>
              )}
            </Stack>
          </Container>
        </AppBar>

        <AnimatePresence>
          {isDesktop && activeGroup && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              onMouseEnter={clearCloseTimer}
              onMouseLeave={scheduleHoverClose}
              style={{ position: 'absolute', left: 0, right: 0, top: '100%' }}
            >
              <Box sx={{ bgcolor: alpha('#ffffff', 0.97), borderBottom: '1px solid', borderColor: alpha('#0f172a', 0.1), boxShadow: `0 20px 48px ${alpha('#0f172a', 0.1)}` }}>
                <Container maxWidth="lg" sx={{ py: 2.25 }}>
                  <Box sx={{ display: 'grid', gridTemplateColumns: { md: '30% 70%' }, gap: 2.5 }}>
                    <Box sx={{ borderRadius: 2, p: 2.25, bgcolor: alpha('#0ea5e9', 0.08) }}>
                      <Typography variant="overline" sx={{ color: '#0369a1', fontWeight: 700 }}>{activeGroup.label}</Typography>
                      <Typography sx={{ mt: 0.5, color: '#0f172a', fontWeight: 700, fontSize: '1.05rem' }}>{activeGroup.introTitle}</Typography>
                      <Typography sx={{ mt: 1, color: alpha('#0f172a', 0.68), fontSize: '0.94rem', lineHeight: 1.55 }}>
                        {activeGroup.introDescription}
                      </Typography>
                    </Box>

                    {activeGroup.layout === 'sections' ? (
                      <Stack spacing={2}>
                        {activeGroup.label === 'Product' ? (
                          <Stack spacing={2.25}>
                            {(activeGroup.sections as MegaSection[]).map((section) => (
                              <MegaMenuDesktopSectionBlock
                                key={section.sectionTitle}
                                section={section}
                                inGrid={false}
                                onLinkClick={closeAll}
                              />
                            ))}
                          </Stack>
                        ) : (
                          <Box
                            sx={{
                              display: 'grid',
                              gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(4, minmax(0, 1fr))' },
                              gap: 2,
                            }}
                          >
                            {(activeGroup.sections as MegaSection[]).map((section) => (
                              <MegaMenuDesktopSectionBlock
                                key={section.sectionTitle}
                                section={section}
                                inGrid
                                onLinkClick={closeAll}
                              />
                            ))}
                          </Box>
                        )}
                        {activeGroup.footerCta ? (
                          <Button
                            component={NextLink as any}
                            href={activeGroup.footerCta.href}
                            variant="outlined"
                            onClick={closeAll}
                            sx={{
                              alignSelf: 'flex-start',
                              textTransform: 'none',
                              fontWeight: 700,
                              px: 2.25,
                              py: 0.85,
                              borderRadius: 1.5,
                              borderColor: alpha('#0ea5e9', 0.55),
                              color: '#0369a1',
                              '&:hover': {
                                borderColor: '#0284c7',
                                bgcolor: alpha('#0ea5e9', 0.06),
                              },
                            }}
                          >
                            {activeGroup.footerCta.label}
                          </Button>
                        ) : null}
                      </Stack>
                    ) : (
                    <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 1.15 }}>
                      {activeGroup.items.map((item) => {
                        const Icon = item.icon;
                        return (
                          <Button
                            key={item.title}
                            component={NextLink as any}
                            href={item.href}
                            onClick={closeAll}
                            sx={{
                              textTransform: 'none',
                              justifyContent: 'flex-start',
                              alignItems: 'flex-start',
                              p: 1.25,
                              borderRadius: 1.5,
                              color: 'inherit',
                              transition: 'transform 0.18s ease, background-color 0.18s ease',
                              '&:hover': {
                                bgcolor: alpha('#0ea5e9', 0.08),
                                transform: 'translateX(4px)',
                              },
                            }}
                          >
                            <Stack direction="row" spacing={1.1} alignItems="flex-start" sx={{ textAlign: 'left' }}>
                                <Box sx={{ color: '#06b6d4', mt: 0.2, flexShrink: 0 }}>
                                  <Icon size={17} strokeWidth={2} />
                                </Box>
                              <Box>
                                <Typography sx={{ fontWeight: 600, color: '#0f172a', lineHeight: 1.25 }}>{item.title}</Typography>
                                <Typography sx={{ mt: 0.35, color: alpha('#0f172a', 0.58), fontSize: '0.82rem', lineHeight: 1.45 }}>
                                  {item.description}
                                </Typography>
                              </Box>
                            </Stack>
                          </Button>
                        );
                      })}
                    </Box>
                    )}
                  </Box>
                </Container>
              </Box>
            </motion.div>
          )}
        </AnimatePresence>

        <Drawer
          anchor="left"
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          slotProps={{ paper: { sx: { width: '100%', maxWidth: '100vw' } } }}
        >
          <Box sx={{ minHeight: '100%', bgcolor: '#f8fafc' }}>
            <Stack direction="row" alignItems="center" spacing={1} sx={{ px: 1, py: 1, pr: 2 }}>
              <IconButton aria-label="Close menu" edge="start" onClick={() => setMobileOpen(false)} sx={{ color: '#0f172a' }}>
                <CloseIcon />
              </IconButton>
              <Stack spacing={0.1} sx={{ flex: 1 }}>
                <Stack spacing={0.1} sx={{ width: 'fit-content' }}>
                  <Typography sx={{ fontWeight: 800, color: '#0f172a', fontSize: 20, lineHeight: 1 }}>
                    {askableHomepageV2Links.branding.name}
                  </Typography>
                  <Typography sx={{ color: '#475569', fontSize: 11, fontWeight: 600, textAlign: 'right' }}>
                    {askableHomepageV2Links.branding.subscript}
                  </Typography>
                </Stack>
              </Stack>
            </Stack>
            <Divider />
            <Box sx={{ px: 2, py: 1.5, display: 'flex', flexDirection: 'column', gap: 1 }}>
              <Button
                component={NextLink as any}
                href={CTA_TRY_DEMO_HREF}
                variant="contained"
                fullWidth
                sx={{ textTransform: 'none', fontWeight: 700 }}
                onClick={() => setMobileOpen(false)}
              >
                Try Demo
              </Button>
              <Button
                component={NextLink as any}
                href={CTA_BOOK_FOUNDER_HREF}
                variant="outlined"
                fullWidth
                sx={{ textTransform: 'none', fontWeight: 700 }}
                onClick={() => {
                  trackBookDemoClick('navbar');
                  setMobileOpen(false);
                }}
              >
                Book Founder Demo
              </Button>
            </Box>
            <Divider />

            <Box sx={{ p: 2 }}>
              <Stack spacing={1}>
                {TOP_NAV_ITEMS.map((item) => {
                  if (isMegaItem(item)) {
                    const group = MEGA_GROUPS[item];
                    return (
                      <Accordion
                        key={item}
                        expanded={mobileMegaExpanded === item}
                        onChange={(_, expanded) => setMobileMegaExpanded(expanded ? item : false)}
                        disableGutters
                        elevation={0}
                        sx={{
                          border: '1px solid',
                          borderColor: alpha('#0f172a', 0.1),
                          borderRadius: '10px !important',
                          overflow: 'hidden',
                          '&:before': { display: 'none' },
                        }}
                      >
                  <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                    <Typography sx={{ fontWeight: 700, color: '#0f172a' }}>{group.label}</Typography>
                  </AccordionSummary>
                  <AccordionDetails>
                          <Button
                            type="button"
                            variant="text"
                            size="small"
                            startIcon={<ArrowBackIcon />}
                            onClick={() => setMobileMegaExpanded(false)}
                            sx={{ textTransform: 'none', color: '#0f172a', fontWeight: 600, mb: 1, px: 0.5, minWidth: 0 }}
                          >
                            Back
                          </Button>
                          <Typography sx={{ color: alpha('#0f172a', 0.65), fontSize: '0.9rem', mb: 1.5 }}>
                      {group.introTitle} — {group.introDescription}
                    </Typography>
                          {group.layout === 'sections' ? (
                            <Stack spacing={2}>
                              <Stack spacing={2}>
                                {(group.sections as MegaSection[]).map((section) => {
                                  const mc = section.itemColumns;
                                  const muted = section.emphasis === 'mutedPanel';
                                  const compact = mc === 2 || mc === 3;
                                  const mobileItemNodes = section.items.map((linkItem) => {
                                    const Icon = linkItem.icon;
                                    const external = linkItem.href.startsWith('http');
                                    return (
                                      <Button
                                        key={`${section.sectionTitle}-${linkItem.title}`}
                                        component={NextLink as any}
                                        href={linkItem.href}
                                        {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                                        onClick={() => setMobileOpen(false)}
                                        sx={{
                                          textTransform: 'none',
                                          justifyContent: 'flex-start',
                                          color: '#0f172a',
                                          px: compact ? (mc === 3 ? 0.5 : 0.65) : 1,
                                          py: 0.65,
                                          borderRadius: 1.2,
                                          minWidth: 0,
                                        }}
                                      >
                                        <Stack direction="row" spacing={0.65} alignItems="flex-start" sx={{ textAlign: 'left', minWidth: 0 }}>
                                          <Box sx={{ color: '#06b6d4', flexShrink: 0 }}>
                                            <Icon size={mc === 3 ? 14 : compact ? 15 : 16} />
                                          </Box>
                                          <Box sx={{ minWidth: 0 }}>
                                            <Typography
                                              sx={{
                                                fontWeight: 600,
                                                lineHeight: 1.2,
                                                fontSize: compact ? (mc === 3 ? '0.72rem' : '0.82rem') : undefined,
                                              }}
                                            >
                                              {linkItem.title}
                                            </Typography>
                                            <Typography
                                              sx={{
                                                color: alpha('#0f172a', 0.55),
                                                fontSize: compact ? (mc === 3 ? '0.62rem' : '0.7rem') : '0.78rem',
                                                lineHeight: 1.3,
                                              }}
                                            >
                                              {linkItem.description}
                                            </Typography>
                                          </Box>
                                        </Stack>
                                      </Button>
                                    );
                                  });
                                  return (
                                    <Box
                                      key={section.sectionTitle}
                                      sx={
                                        muted
                                          ? {
                                              bgcolor: alpha('#f1f5f9', 0.98),
                                              border: '1px solid',
                                              borderColor: alpha('#cbd5e1', 0.85),
                                              borderRadius: 2,
                                              p: 1.5,
                                              boxShadow: `inset 0 1px 0 ${alpha('#ffffff', 0.95)}`,
                                            }
                                          : undefined
                                      }
                                    >
                                      <Typography
                                        variant="overline"
                                        sx={{
                                          display: 'block',
                                          color: alpha('#0f172a', muted ? 0.5 : 0.55),
                                          fontWeight: 700,
                                          mb: 0.75,
                                        }}
                                      >
                                        {section.sectionTitle}
                                      </Typography>
                                      {mc === 3 ? (
                                        <Box
                                          sx={{
                                            display: 'grid',
                                            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                                            gap: 0.35,
                                            columnGap: 0.5,
                                          }}
                                        >
                                          {mobileItemNodes}
                                        </Box>
                                      ) : mc === 2 ? (
                                        <Box
                                          sx={{
                                            display: 'grid',
                                            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                                            gap: 0.5,
                                            columnGap: 0.75,
                                          }}
                                        >
                                          {mobileItemNodes}
                                        </Box>
                                      ) : (
                                        <Stack spacing={0.35}>{mobileItemNodes}</Stack>
                                      )}
                                    </Box>
                                  );
                                })}
                              </Stack>
                              {group.footerCta ? (
                                <Button
                                  component={NextLink as any}
                                  href={group.footerCta.href}
                                  variant="outlined"
                                  fullWidth
                                  onClick={() => setMobileOpen(false)}
                                  sx={{
                                    textTransform: 'none',
                                    fontWeight: 700,
                                    borderColor: alpha('#0ea5e9', 0.55),
                                    color: '#0369a1',
                                  }}
                                >
                                  {group.footerCta.label}
                                </Button>
                              ) : null}
                            </Stack>
                          ) : (
                            <Stack spacing={0.35}>
                              {group.items.map((linkItem) => {
                                const Icon = linkItem.icon;
                        return (
                          <Button
                                    key={linkItem.title}
                            component={NextLink as any}
                                    href={linkItem.href}
                            onClick={() => setMobileOpen(false)}
                                    sx={{
                                      textTransform: 'none',
                                      justifyContent: 'flex-start',
                                      color: '#0f172a',
                                      px: 1,
                                      py: 0.85,
                                      borderRadius: 1.2,
                                    }}
                          >
                            <Stack direction="row" spacing={1} alignItems="center">
                                      <Box sx={{ color: '#06b6d4' }}>
                                        <Icon size={16} />
                                      </Box>
                              <Box sx={{ textAlign: 'left' }}>
                                        <Typography sx={{ fontWeight: 600, lineHeight: 1.25 }}>{linkItem.title}</Typography>
                                        <Typography sx={{ color: alpha('#0f172a', 0.55), fontSize: '0.78rem' }}>
                                          {linkItem.description}
                                        </Typography>
                              </Box>
                            </Stack>
                          </Button>
                        );
                      })}
                    </Stack>
                          )}
                  </AccordionDetails>
                </Accordion>
                    );
                  }
                  const href = NAV_LINKS[item];
                  return (
                  <Button
                      key={item}
                    component={NextLink as any}
                      href={href ?? '#'}
                    onClick={() => setMobileOpen(false)}
                      sx={{
                        textTransform: 'none',
                        justifyContent: 'flex-start',
                        color: '#0f172a',
                        fontWeight: 600,
                        border: '1px solid',
                        borderColor: alpha('#0f172a', 0.1),
                        borderRadius: '10px',
                        py: 1.25,
                        px: 1.5,
                        transition: 'background-color 0.18s ease, border-color 0.18s ease',
                        '&:hover': {
                          bgcolor: alpha('#0ea5e9', 0.08),
                          borderColor: alpha('#0ea5e9', 0.35),
                        },
                      }}
                    >
                      {item}
                  </Button>
                  );
                })}
              </Stack>
            </Box>
          </Box>
        </Drawer>
      </Box>
    </ClickAwayListener>
  );
}
