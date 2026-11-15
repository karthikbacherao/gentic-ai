'use client';

import Breadcrumbs from '@mui/material/Breadcrumbs';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import type { PretotypingCmsSectionId } from '@/cms/pretotyping';

export type PretotypingScreen = 'explainer' | 'process' | 'report';

type Crumb = { id: PretotypingScreen; label: string };

function crumbsForSection(sectionId: PretotypingCmsSectionId): Crumb[] {
  if (sectionId === 'painted_door') {
    return [
      { id: 'explainer', label: 'Explainer' },
      { id: 'report', label: 'Coming next' },
    ];
  }
  return [
    { id: 'explainer', label: 'Explainer' },
    { id: 'process', label: 'Process' },
    { id: 'report', label: 'Outcome' },
  ];
}

type Props = {
  sectionId: PretotypingCmsSectionId;
  screen: PretotypingScreen;
  locked: boolean;
  onNavigate: (screen: PretotypingScreen) => void;
};

export function PretotypingBreadcrumbs({ sectionId, screen, locked, onNavigate }: Props) {
  const crumbs = crumbsForSection(sectionId);
  const activeIndex = Math.max(
    0,
    crumbs.findIndex((c) => c.id === screen),
  );

  return (
    <Breadcrumbs aria-label="Section progress" sx={{ mb: 2.5, mt: -1 }} separator="›">
      {crumbs.map((crumb, index) => {
        const isActive = crumb.id === screen;
        const canJump =
          index < activeIndex ||
          (locked && (crumb.id === 'report' || crumb.id === 'process')) ||
          index === activeIndex;

        if (isActive) {
          return (
            <Typography key={crumb.id} color="text.primary" fontWeight={700} variant="body2">
              {crumb.label}
            </Typography>
          );
        }

        if (!canJump || (index > activeIndex && !locked)) {
          return (
            <Typography key={crumb.id} color="text.disabled" variant="body2">
              {crumb.label}
            </Typography>
          );
        }

        return (
          <Link
            key={crumb.id}
            component="button"
            type="button"
            underline="hover"
            color="inherit"
            variant="body2"
            onClick={() => onNavigate(crumb.id)}
            sx={{ cursor: 'pointer' }}
          >
            {crumb.label}
          </Link>
        );
      })}
    </Breadcrumbs>
  );
}
