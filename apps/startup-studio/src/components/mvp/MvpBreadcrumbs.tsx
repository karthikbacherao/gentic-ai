'use client';

import Breadcrumbs from '@mui/material/Breadcrumbs';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import type { MvpCmsSectionId } from '@/cms/mvp-scoping';

export type MvpScreen = 'explainer' | 'pathway' | 'process' | 'report';

type Crumb = { id: string; label: string; screen: MvpScreen };

function crumbsForSection(
  sectionId: MvpCmsSectionId,
  processStep?: string,
): Crumb[] {
  if (sectionId === 'boundary') {
    return [
      { id: 'explainer', label: 'Explainer', screen: 'explainer' },
      { id: 'pathway', label: 'Pathway', screen: 'pathway' },
      { id: 'process', label: 'Calibrate', screen: 'process' },
      { id: 'report', label: 'Outcome', screen: 'report' },
    ];
  }
  if (sectionId === 'candidates') {
    return [
      { id: 'explainer', label: 'Explainer', screen: 'explainer' as const },
      { id: 'journeys', label: 'Journeys', screen: 'process' as const },
      { id: 'shortlist', label: 'Shortlist', screen: 'process' as const },
      { id: 'report', label: 'Outcome', screen: 'report' as const },
    ];
  }
  if (sectionId === 'prd') {
    return [
      { id: 'explainer', label: 'Explainer', screen: 'explainer' },
      { id: 'goals', label: 'Release goals', screen: 'process' },
      { id: 'features', label: 'Approve features', screen: 'process' },
      { id: 'report', label: 'Outcome', screen: 'report' },
    ];
  }
  return [
    { id: 'explainer', label: 'Explainer', screen: 'explainer' },
    { id: 'process', label: sectionId === 'ruthless_editor' ? 'Pri / Sev' : 'Process', screen: 'process' },
    { id: 'report', label: 'Outcome', screen: 'report' },
  ];
}

function activeCrumbId(
  sectionId: MvpCmsSectionId,
  screen: MvpScreen,
  processStep?: string,
): string {
  if (screen === 'explainer' || screen === 'pathway' || screen === 'report') return screen;
  if (sectionId === 'candidates') {
    return processStep === 'shortlist_features' ? 'shortlist' : 'journeys';
  }
  if (sectionId === 'prd') {
    if (
      processStep === 'approve_features' ||
      processStep === 'validate' ||
      processStep === 'lock'
    ) {
      return 'features';
    }
    return 'goals';
  }
  return 'process';
}

type Props = {
  sectionId: MvpCmsSectionId;
  screen: MvpScreen;
  locked: boolean;
  processStep?: string;
  onNavigate: (screen: MvpScreen, processStep?: string) => void;
};

export function MvpBreadcrumbs({
  sectionId,
  screen,
  locked,
  processStep,
  onNavigate,
}: Props) {
  const crumbs = crumbsForSection(sectionId, processStep);
  const activeId = activeCrumbId(sectionId, screen, processStep);
  const activeIndex = Math.max(
    0,
    crumbs.findIndex((c) => c.id === activeId),
  );

  return (
    <Breadcrumbs aria-label="Section progress" sx={{ mb: 2.5, mt: -1 }} separator="›">
      {crumbs.map((crumb, index) => {
        const isActive = crumb.id === activeId;
        const canJump =
          index < activeIndex ||
          (locked && crumb.screen === 'report') ||
          (locked && crumb.screen === 'process') ||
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
            onClick={() => {
              if (crumb.id === 'shortlist') {
                onNavigate('process', 'shortlist_features');
                return;
              }
              if (crumb.id === 'journeys') {
                onNavigate('process', 'draft_journeys');
                return;
              }
              if (crumb.id === 'features') {
                onNavigate('process', 'approve_features');
                return;
              }
              if (crumb.id === 'goals') {
                onNavigate('process', 'release_goals');
                return;
              }
              onNavigate(crumb.screen);
            }}
            sx={{ cursor: 'pointer' }}
          >
            {crumb.label}
          </Link>
        );
      })}
    </Breadcrumbs>
  );
}
