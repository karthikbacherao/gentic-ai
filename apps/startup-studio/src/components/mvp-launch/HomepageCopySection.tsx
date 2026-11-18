'use client';

import Alert from '@mui/material/Alert';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { mvpLaunchCopy } from '@/cms/mvp-launch';
import type { HomepageCopyDraft, HomepageSectionKind } from '@/lib/mvp-launch/artifacts/schemas';
import { MvpActionPage } from '@/components/mvp/MvpActionPage';

const KIND_LABELS: Record<HomepageSectionKind, string> = {
  hero: 'Hero',
  problem: 'Problem',
  solution: 'Solution',
  features: 'Features',
  proof: 'Proof',
  audience: 'Audience',
  onboarding: 'Onboarding',
  faq: 'FAQ',
  final_cta: 'Final CTA',
};

type Props = {
  draft: HomepageCopyDraft;
  locked?: boolean;
  outcomeView?: boolean;
  onChange?: (draft: HomepageCopyDraft) => void;
};

export function HomepageCopySection({ draft, locked, outcomeView, onChange }: Props) {
  const canEdit = Boolean(onChange) && !locked && !outcomeView;

  if (outcomeView || locked) {
    return (
      <Stack spacing={2} id="launchos-mvp-launch-homepage-report">
        <Alert severity="success">
          <Typography fontWeight={700}>{mvpLaunchCopy.congratulations.homepageApproved.title}</Typography>
          <Typography variant="body2">{mvpLaunchCopy.congratulations.homepageApproved.body}</Typography>
        </Alert>
        <Typography variant="subtitle1" fontWeight={700}>
          {draft.releaseName}
        </Typography>
        {draft.sections.map((section) => (
          <Stack key={section.id} spacing={0.5}>
            <Typography variant="caption" color="text.secondary">
              {KIND_LABELS[section.kind]}
            </Typography>
            <Typography variant="subtitle2" fontWeight={700}>
              {section.headline}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {section.body}
            </Typography>
            {section.ctaLabel ? (
              <Typography variant="body2">CTA: {section.ctaLabel}</Typography>
            ) : null}
          </Stack>
        ))}
      </Stack>
    );
  }

  return (
    <Stack spacing={3} id="launchos-mvp-launch-homepage-form">
      <MvpActionPage
        title="Edit homepage sections"
        description="Tune the prefilled copy so it matches your voice. Keep 5–9 sections and always end with a Final CTA."
        callToAction="Edit sections, then Approve homepage."
      >
        <TextField
          label="Release name"
          fullWidth
          disabled={!canEdit}
          value={draft.releaseName}
          onChange={(e) => onChange?.({ ...draft, releaseName: e.target.value })}
        />
        {!draft.sections.length ? (
          <Alert severity="info">{mvpLaunchCopy.emptyHomepageHint}</Alert>
        ) : null}
        {draft.sections.map((section, index) => (
          <Stack key={section.id} spacing={1.5} sx={{ borderTop: 1, borderColor: 'divider', pt: 2 }}>
            <TextField
              select
              label="Section type"
              disabled={!canEdit}
              value={section.kind}
              onChange={(e) => {
                const sections = draft.sections.slice();
                sections[index] = {
                  ...section,
                  kind: e.target.value as HomepageSectionKind,
                };
                onChange?.({ ...draft, sections });
              }}
            >
              {Object.entries(KIND_LABELS).map(([value, label]) => (
                <MenuItem key={value} value={value}>
                  {label}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label="Headline"
              fullWidth
              disabled={!canEdit}
              value={section.headline}
              onChange={(e) => {
                const sections = draft.sections.slice();
                sections[index] = { ...section, headline: e.target.value };
                onChange?.({ ...draft, sections });
              }}
            />
            <TextField
              label="Body"
              fullWidth
              multiline
              minRows={2}
              disabled={!canEdit}
              value={section.body}
              onChange={(e) => {
                const sections = draft.sections.slice();
                sections[index] = { ...section, body: e.target.value };
                onChange?.({ ...draft, sections });
              }}
            />
            {section.kind === 'hero' || section.kind === 'final_cta' ? (
              <TextField
                label="CTA label"
                fullWidth
                disabled={!canEdit}
                value={section.ctaLabel || ''}
                onChange={(e) => {
                  const sections = draft.sections.slice();
                  sections[index] = { ...section, ctaLabel: e.target.value };
                  onChange?.({ ...draft, sections });
                }}
              />
            ) : null}
            {section.bullets?.length ? (
              <TextField
                label="Bullets (one per line)"
                fullWidth
                multiline
                minRows={2}
                disabled={!canEdit}
                value={(section.bullets || []).join('\n')}
                onChange={(e) => {
                  const sections = draft.sections.slice();
                  sections[index] = {
                    ...section,
                    bullets: e.target.value
                      .split('\n')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  };
                  onChange?.({ ...draft, sections });
                }}
              />
            ) : null}
          </Stack>
        ))}
      </MvpActionPage>
    </Stack>
  );
}
