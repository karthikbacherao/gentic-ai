'use client';

import * as React from 'react';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { mvpCopy } from '@/cms/mvp-scoping';
import type { FeatureCandidate, PrdDraft } from '@/lib/mvp/artifacts/schemas';
import { JourneyReadableList } from './JourneyReadableList';
import { UNIFIED_PRIORITY, toUnifiedPriority, unifiedLabel } from './FeatureCandidateTable';

type Props = {
  draft: PrdDraft;
  /** When true, markdown field is editable. */
  markdownEditable?: boolean;
  onMarkdownChange?: (markdown: string) => void;
};

function featuresByPriority(features: FeatureCandidate[]) {
  return UNIFIED_PRIORITY.map((band) => ({
    ...band,
    rows: features.filter((f) => toUnifiedPriority(f) === band.value),
  }));
}

function BulletList({ items, empty }: { items: string[]; empty: string }) {
  if (!items.length) {
    return (
      <Typography variant="body2" color="text.secondary">
        {empty}
      </Typography>
    );
  }
  return (
    <Stack component="ul" spacing={0.5} sx={{ m: 0, pl: 2.5 }}>
      {items.map((item) => (
        <Typography key={item} component="li" variant="body2">
          {item}
        </Typography>
      ))}
    </Stack>
  );
}

function FeatureSectionTable({
  rows,
  showDeliveryMode,
}: {
  rows: FeatureCandidate[];
  showDeliveryMode: boolean;
}) {
  if (!rows.length) {
    return (
      <Typography variant="body2" color="text.secondary">
        None in this band.
      </Typography>
    );
  }
  return (
    <TableContainer component={Paper} variant="outlined" sx={{ overflowX: 'auto' }}>
      <Table size="small" sx={{ minWidth: showDeliveryMode ? 720 : 640 }}>
        <TableHead>
          <TableRow>
            <TableCell>ID</TableCell>
            <TableCell>Name</TableCell>
            <TableCell>Priority</TableCell>
            <TableCell>Sev</TableCell>
            <TableCell>Days</TableCell>
            <TableCell>Credits</TableCell>
            {showDeliveryMode ? <TableCell>Mode</TableCell> : null}
            <TableCell>Release</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((f) => (
            <TableRow key={f.featId}>
              <TableCell>
                <Typography variant="body2" fontWeight={600}>
                  {f.featId}
                </Typography>
              </TableCell>
              <TableCell>
                <Typography variant="body2">{f.name}</Typography>
                {f.valueSummary ? (
                  <Typography variant="caption" color="text.secondary" display="block">
                    {f.valueSummary}
                  </Typography>
                ) : null}
              </TableCell>
              <TableCell>
                <Typography variant="body2">{unifiedLabel(f)}</Typography>
              </TableCell>
              <TableCell>{f.sev}</TableCell>
              <TableCell>
                <Typography variant="body2" fontWeight={600}>
                  {f.effortDays}
                </Typography>
              </TableCell>
              <TableCell>{f.effortCredits}</TableCell>
              {showDeliveryMode ? <TableCell>{f.deliveryMode}</TableCell> : null}
              <TableCell>{f.targetRelease}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

export function PrdReadableReport({ draft, markdownEditable, onMarkdownChange }: Props) {
  const [showMarkdown, setShowMarkdown] = React.useState(false);
  const bands = featuresByPriority(draft.features);
  const showDeliveryMode = draft.features.some(
    (f) => f.deliveryMode === 'concierge' || f.deliveryMode === 'hybrid',
  );

  return (
    <Stack spacing={3}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1}
        alignItems={{ sm: 'flex-start' }}
        justifyContent="space-between"
      >
        <Stack spacing={0.5}>
          <Typography variant="h5" fontWeight={800}>
            {draft.releaseName || 'MVP v1.0'}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Pathway {draft.pathwayId} · {draft.creditBudget} credits ≈ {draft.buildTimeBoxDays}{' '}
            builder days
          </Typography>
        </Stack>
        {draft.prdMarkdown ? (
          <Button
            size="small"
            variant={showMarkdown ? 'outlined' : 'contained'}
            onClick={() => setShowMarkdown((v) => !v)}
            sx={{ flexShrink: 0 }}
          >
            {showMarkdown ? mvpCopy.hideMarkdown : mvpCopy.viewMarkdown}
          </Button>
        ) : null}
      </Stack>

      {showMarkdown && draft.prdMarkdown ? (
        <Stack spacing={1}>
          <Typography variant="subtitle1" fontWeight={700}>
            Markdown
          </Typography>
          {markdownEditable && onMarkdownChange ? (
            <TextField
              multiline
              minRows={14}
              fullWidth
              value={draft.prdMarkdown}
              onChange={(e) => onMarkdownChange(e.target.value)}
            />
          ) : (
            <Paper variant="outlined" sx={{ p: 2, overflowX: 'auto' }}>
              <Typography
                component="pre"
                variant="body2"
                sx={{ m: 0, whiteSpace: 'pre-wrap', fontFamily: 'ui-monospace, monospace' }}
              >
                {draft.prdMarkdown}
              </Typography>
            </Paper>
          )}
        </Stack>
      ) : (
        <>
          <Stack spacing={1}>
            <Typography variant="h6" fontWeight={700}>
              Overview
            </Typography>
            <Typography variant="body1">
              This Final PRD scopes the smallest cohesive product for pathway{' '}
              <strong>{draft.pathwayId}</strong> within{' '}
              <strong>
                {draft.creditBudget} credits (~{draft.buildTimeBoxDays} days)
              </strong>
              . Beachhead ICPs:{' '}
              {draft.beachheadIcpIds.length ? draft.beachheadIcpIds.join(', ') : 'TBD'}.
            </Typography>
          </Stack>

          <Stack spacing={1}>
            <Typography variant="h6" fontWeight={700}>
              Activation goals
            </Typography>
            <BulletList items={draft.activationGoals} empty="No activation goals yet." />
          </Stack>

          <Stack spacing={1}>
            <Typography variant="h6" fontWeight={700}>
              Retention goals
            </Typography>
            <BulletList items={draft.retentionGoals} empty="No retention goals yet." />
          </Stack>

          <Stack spacing={1}>
            <Typography variant="h6" fontWeight={700}>
              Explicit non-goals
            </Typography>
            <BulletList items={draft.explicitNonGoals} empty="No explicit non-goals listed." />
          </Stack>

          <JourneyReadableList journeys={draft.journeys} title="User journeys" />

          <Stack spacing={2}>
            <Typography variant="h6" fontWeight={700}>
              Feature list by priority
            </Typography>
            {bands.map((band) => (
              <Stack key={band.value} spacing={1}>
                <Typography variant="subtitle1" fontWeight={700}>
                  {band.label}
                  <Typography component="span" variant="body2" color="text.secondary" sx={{ ml: 1 }}>
                    ({band.rows.length})
                  </Typography>
                </Typography>
                <FeatureSectionTable rows={band.rows} showDeliveryMode={showDeliveryMode} />
              </Stack>
            ))}
          </Stack>

          <Stack spacing={1}>
            <Typography variant="h6" fontWeight={700}>
              NFR & telemetry
            </Typography>
            <Typography variant="body2">
              <strong>Accuracy:</strong> {draft.nfr.accuracyNotes || 'TBD'}
            </Typography>
            <Typography variant="body2">
              <strong>Security:</strong> {draft.nfr.securityNotes || 'TBD'}
            </Typography>
            {draft.nfr.unitEconomicsCeiling ? (
              <Typography variant="body2">
                <strong>Unit economics ceiling:</strong> {draft.nfr.unitEconomicsCeiling}
              </Typography>
            ) : null}
            {draft.nfr.telemetryEvents?.length ? (
              <TableContainer component={Paper} variant="outlined">
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Event</TableCell>
                      <TableCell>Purpose</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {draft.nfr.telemetryEvents.map((t) => (
                      <TableRow key={t.event}>
                        <TableCell>
                          <Typography variant="body2" fontFamily="ui-monospace, monospace">
                            {t.event}
                          </Typography>
                        </TableCell>
                        <TableCell>{t.purpose}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            ) : (
              <Typography variant="body2" color="text.secondary">
                No telemetry events listed.
              </Typography>
            )}
          </Stack>
        </>
      )}
    </Stack>
  );
}
