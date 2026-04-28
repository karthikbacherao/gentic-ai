'use client';

import React from 'react';
import NextLink from 'next/link';
import {
  AppBar,
  Box,
  Button,
  Container,
  Divider,
  Drawer,
  IconButton,
  Link as MuiLink,
  List,
  ListItemButton,
  ListItemText,
  Paper,
  Popover,
  Stack,
  Toolbar,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import { alpha } from '@mui/material/styles';
import type { HomepageV3MegaColumn } from '@/cms/askable-homepage-v3';
import type { HomepageV3SpacingVariant, HomepageV3Sx } from './types';

export type MainNavbarProps = {
  brandLabel: string;
  brandSubscript?: string;
  brandHref: string;
  megaMenu: HomepageV3MegaColumn[];
  startFreeTrialLabel: string;
  startFreeTrialHref: string;
  bookDemoLabel: string;
  bookDemoHref: string;
  variant?: HomepageV3SpacingVariant;
  sx?: HomepageV3Sx;
};

export default function MainNavbar({
  brandLabel,
  brandSubscript,
  brandHref,
  megaMenu,
  startFreeTrialLabel,
  startFreeTrialHref,
  bookDemoLabel,
  bookDemoHref,
  variant = 'standard',
  sx,
}: MainNavbarProps) {
  const theme = useTheme();
  const isMdUp = useMediaQuery(theme.breakpoints.up('md'));
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [anchorEl, setAnchorEl] = React.useState<HTMLElement | null>(null);
  const [openColumnId, setOpenColumnId] = React.useState<string | null>(null);
  const closeTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const toolbarMinHeight = variant === 'dense' ? 56 : variant === 'compact' ? 60 : 68;

  const clearClose = () => {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  };

  const scheduleClose = () => {
    clearClose();
    closeTimer.current = setTimeout(() => {
      setAnchorEl(null);
      setOpenColumnId(null);
    }, 420);
  };

  React.useEffect(() => {
    return () => {
      clearClose();
    };
  }, []);

  const openMega = (event: React.MouseEvent<HTMLElement>, columnId: string) => {
    clearClose();
    setAnchorEl(event.currentTarget);
    setOpenColumnId(columnId);
  };

  const activeColumn = megaMenu.find((c) => c.id === openColumnId);

  return (
    <AppBar
      position="sticky"
      color="transparent"
      elevation={0}
      onMouseEnter={clearClose}
      onMouseLeave={scheduleClose}
      sx={[
        (t) => ({
          top: 0,
          zIndex: t.zIndex.appBar,
          borderBottom: '1px solid',
          borderColor: alpha(t.palette.divider, 0.85),
          background: alpha(t.palette.background.paper, 0.72),
          backdropFilter: 'saturate(160%) blur(14px)',
          WebkitBackdropFilter: 'saturate(160%) blur(14px)',
        }),
        ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
      ]}
    >
      <Container maxWidth="lg">
        <Toolbar disableGutters sx={{ minHeight: toolbarMinHeight, gap: 1.5, py: variant === 'dense' ? 0.5 : 1 }}>
          <IconButton
            color="inherit"
            edge="start"
            aria-label="open menu"
            onClick={() => setMobileOpen(true)}
            sx={{ display: { xs: 'inline-flex', md: 'none' } }}
          >
            <MenuIcon />
          </IconButton>

          <MuiLink
            component={NextLink}
            href={brandHref}
            underline="none"
            color="inherit"
            sx={{ mr: { md: 2 } }}
          >
            <Stack spacing={0.1}>
              <Typography sx={{ fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1 }}>
                {brandLabel}
              </Typography>
              {brandSubscript ? (
                <Typography
                  sx={{
                    fontSize: 11,
                    color: 'text.secondary',
                    fontWeight: 600,
                    lineHeight: 1.1,
                    textAlign: 'right',
                    alignSelf: 'flex-end',
                  }}
                >
                  {brandSubscript}
                </Typography>
              ) : null}
            </Stack>
          </MuiLink>

          <Stack
            direction="row"
            spacing={0.5}
            sx={{ display: { xs: 'none', md: 'flex' }, flex: 1 }}
          >
            {megaMenu.map((col) => (
              <Button
                key={col.id}
                color="inherit"
                onMouseEnter={(e) => openMega(e, col.id)}
                sx={{ textTransform: 'none', fontWeight: 600, px: 1.25 }}
              >
                {col.label}
              </Button>
            ))}
          </Stack>

          <Stack direction="row" spacing={1} sx={{ ml: { xs: 'auto', md: 0 } }}>
            <Button
              component={NextLink}
              href={bookDemoHref}
              variant="outlined"
              color="inherit"
              size={variant === 'dense' ? 'small' : 'medium'}
              sx={{ textTransform: 'none', display: { xs: 'none', sm: 'inline-flex' } }}
            >
              {bookDemoLabel}
            </Button>
            <Button
              component={NextLink}
              href={startFreeTrialHref}
              variant="contained"
              color="primary"
              size={variant === 'dense' ? 'small' : 'medium'}
              sx={{ textTransform: 'none', fontWeight: 700 }}
            >
              {startFreeTrialLabel}
            </Button>
          </Stack>
        </Toolbar>
      </Container>

      <Popover
        open={Boolean(anchorEl) && Boolean(activeColumn) && isMdUp}
        anchorEl={anchorEl}
        onClose={() => {
          setAnchorEl(null);
          setOpenColumnId(null);
        }}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
        slotProps={{
          paper: {
            onMouseEnter: clearClose,
            onMouseLeave: scheduleClose,
            sx: { mt: 0.5, minWidth: 320, borderRadius: 2, overflow: 'hidden' },
          },
        }}
        disableRestoreFocus
      >
        {activeColumn && (
          <Paper variant="outlined" sx={{ p: 0, border: 'none', boxShadow: 'none' }}>
            <Box sx={{ px: 2, py: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
              <Typography variant="overline" color="text.secondary">
                {activeColumn.label}
              </Typography>
            </Box>
            <List dense disablePadding sx={{ py: 1 }}>
              {activeColumn.items.map((item) => (
                <ListItemButton
                  key={item.href}
                  component={NextLink}
                  href={item.href}
                  sx={{ alignItems: 'flex-start', py: 1.25 }}
                >
                  <ListItemText
                    primary={item.label}
                    secondary={item.description}
                    primaryTypographyProps={{ fontWeight: 600 }}
                    secondaryTypographyProps={{ variant: 'body2' }}
                  />
                </ListItemButton>
              ))}
            </List>
          </Paper>
        )}
      </Popover>

      <Drawer anchor="left" open={mobileOpen} onClose={() => setMobileOpen(false)}>
        <Box sx={{ width: 300, pt: 2 }} role="presentation">
          <Stack sx={{ px: 2, pb: 1 }} spacing={0.1}>
            <Stack spacing={0.1} sx={{ width: 'fit-content' }}>
              <Typography sx={{ fontWeight: 800 }}>{brandLabel}</Typography>
              {brandSubscript ? (
                <Typography sx={{ fontSize: 11, color: 'text.secondary', fontWeight: 600, textAlign: 'right' }}>
                  {brandSubscript}
                </Typography>
              ) : null}
            </Stack>
          </Stack>
          <Divider />
          {megaMenu.map((col) => (
            <Box key={col.id} sx={{ px: 2, py: 1.5 }}>
              <Typography variant="overline" color="text.secondary">
                {col.label}
              </Typography>
              <List dense disablePadding>
                {col.items.map((item) => (
                  <ListItemButton key={item.href} component={NextLink} href={item.href} onClick={() => setMobileOpen(false)}>
                    <ListItemText primary={item.label} secondary={item.description} />
                  </ListItemButton>
                ))}
              </List>
            </Box>
          ))}
          <Divider sx={{ my: 1 }} />
          <Stack spacing={1} sx={{ px: 2, py: 2 }}>
            <Button component={NextLink} href={startFreeTrialHref} variant="contained" fullWidth onClick={() => setMobileOpen(false)}>
              {startFreeTrialLabel}
            </Button>
            <Button component={NextLink} href={bookDemoHref} variant="outlined" fullWidth onClick={() => setMobileOpen(false)}>
              {bookDemoLabel}
            </Button>
          </Stack>
        </Box>
      </Drawer>
    </AppBar>
  );
}
