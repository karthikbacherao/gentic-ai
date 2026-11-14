'use client';

import Breadcrumbs from '@mui/material/Breadcrumbs';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import type { HypothesisCmsSectionId } from '@/cms/hypothesis';

export type HypothesisScreen = 'explainer' | 'pathway' | 'form' | 'report';

type Crumb = {
  id: HypothesisScreen;
  label: string;
};

function crumbsForSection(sectionId: HypothesisCmsSectionId): Crumb[] {
  if (sectionId === 'rat') {
    return [
      { id: 'explainer', label: 'Explainer' },
      { id: 'form', label: 'Process' },
      { id: 'report', label: 'Report' },
    ];
  }
  return [
    { id: 'explainer', label: 'Explainer' },
    { id: 'pathway', label: 'Pathway' },
    { id: 'form', label: 'Questionnaire' },
    { id: 'report', label: 'Report' },
  ];
}

type Props = {
  sectionId: HypothesisCmsSectionId;
  screen: HypothesisScreen;
  locked: boolean;
  onNavigate: (screen: HypothesisScreen) => void;
};

export function HypothesisBreadcrumbs({ sectionId, screen, locked, onNavigate }: Props) {
  const crumbs = crumbsForSection(sectionId);
  const activeIndex = Math.max(
    0,
    crumbs.findIndex((c) => c.id === screen),
  );

  return (
    <Breadcrumbs
      aria-label="Section progress"
      sx={{ mb: 2.5, mt: -1 }}
      separator="›"
    >
      {crumbs.map((crumb, index) => {
        const isActive = crumb.id === screen;
        const canJump =
          index < activeIndex ||
          (locked && crumb.id === 'report') ||
          (locked && crumb.id === 'form') ||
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
