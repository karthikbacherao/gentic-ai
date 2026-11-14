'use client';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import { hypothesisPathwayCms } from '@/cms/hypothesis';
import type { FormulationDraft } from '@/lib/hypothesis/artifacts/formulation-schema';
import type { Stage51Formulation } from '@/lib/hypothesis/artifacts/formulation-schema';

type Props = {
  draft: FormulationDraft | Stage51Formulation;
};

export function FormulationReport({ draft }: Props) {
  const pathwayMeta = hypothesisPathwayCms[draft.hypothesisPathwayId];
  const xyz = 'a1' in draft ? draft.a1?.masterHypothesis : undefined;
  const variants = 'a1' in draft ? draft.a1?.variants || [] : [];

  return (
    <Stack spacing={3}>
      <Alert severity="success">Hypothesis formulation locked.</Alert>

      <Paper variant="outlined" sx={{ p: 2.5, bgcolor: 'action.hover' }}>
        <Typography variant="overline" color="text.secondary">
          Master problem / solution hypothesis
        </Typography>
        {xyz ? (
          <Stack spacing={1.5} mt={1}>
            <Typography variant="h5" fontWeight={800}>
              {xyz.solutionMechanism}
            </Typography>
            <Typography>
              <strong>For:</strong> {xyz.targetIcp}
            </Typography>
            <Typography>
              <strong>When:</strong> {xyz.triggerEvent}
            </Typography>
            <Typography>
              <strong>Today:</strong> {xyz.statusQuoProblem}
            </Typography>
            <Typography>
              <strong>Price:</strong> {xyz.pricingAnchor}
            </Typography>
            <Box
              sx={{
                mt: 1,
                p: 2,
                borderLeft: '4px solid',
                borderColor: 'primary.main',
                bgcolor: 'background.paper',
              }}
            >
              <Typography variant="subtitle2" fontWeight={700} gutterBottom>
                Falsifiable XYZ prediction
              </Typography>
              <Typography>
                At least <strong>{xyz.xyzPrediction.visitorConversionPercent}%</strong> of targeted
                visitors convert; at least{' '}
                <strong>{xyz.xyzPrediction.minPaidDepositsOrLois}</strong> design partners / leads
                commit a <strong>${xyz.xyzPrediction.depositAmountUsd}</strong> pilot deposit (or{' '}
                {xyz.xyzPrediction.qualifiedLeadDepositPercent}% of qualified leads).
              </Typography>
            </Box>
          </Stack>
        ) : draft.hypothesisPathwayId === 'A2_yc_hair_on_fire' && draft.a2 ? (
          <Stack spacing={1} mt={1}>
            <Typography variant="h5" fontWeight={800}>
              {draft.a2.ahaMoment}
            </Typography>
            <Typography>
              <strong>Bottleneck:</strong> {draft.a2.bottleneck}
            </Typography>
            <Typography>
              <strong>Baseline:</strong> {draft.a2.statusQuoBaseline}
            </Typography>
            <Typography>
              <strong>10× target:</strong> {draft.a2.tenXTarget} (×{draft.a2.speedOrCostMultiple})
            </Typography>
          </Stack>
        ) : draft.hypothesisPathwayId === 'A3_hbs_switching' && draft.a3 ? (
          <Stack spacing={1} mt={1}>
            <Typography variant="h5" fontWeight={800}>
              Switching thesis
            </Typography>
            <Typography>{draft.a3.switchingNarrative}</Typography>
            <Typography variant="body2">
              Push: {draft.a3.push} · Pull: {draft.a3.pull} · Anxiety: {draft.a3.anxiety} · Habit:{' '}
              {draft.a3.habit}
            </Typography>
          </Stack>
        ) : (
          <Typography color="text.secondary">Pathway form locked.</Typography>
        )}
      </Paper>

      <Typography variant="body2" color="text.secondary">
        Pathway: {pathwayMeta.label}
      </Typography>

      <Box>
        <Typography variant="subtitle1" fontWeight={700} gutterBottom>
          Pain → feature experimentation matrix
        </Typography>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>ID</TableCell>
              <TableCell>Kind</TableCell>
              <TableCell>Pain / anxiety</TableCell>
              <TableCell>Status quo</TableCell>
              <TableCell>MVP reliever</TableCell>
              <TableCell>Feature</TableCell>
              <TableCell>v2 exclusion</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {draft.painFeatureMatrix.map((row) => (
              <TableRow key={row.featureId}>
                <TableCell>{row.frictionId}</TableCell>
                <TableCell>{row.kind}</TableCell>
                <TableCell>{row.frictionLabel}</TableCell>
                <TableCell>{row.quantifiedStatusQuo}</TableCell>
                <TableCell>{row.mvpReliever}</TableCell>
                <TableCell>{row.featureId}</TableCell>
                <TableCell>{row.v2Exclusion}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Box>

      {variants.length ? (
        <Box>
          <Typography variant="subtitle1" fontWeight={700} gutterBottom>
            Landing page experiment variants
          </Typography>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Variant</TableCell>
                <TableCell>Persona</TableCell>
                <TableCell>Hero hook</TableCell>
                <TableCell>CTA / gate</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {variants.map((v) => (
                <TableRow key={v.id}>
                  <TableCell>
                    {v.id}
                    {v.isPrimary ? ' (primary)' : ''}
                  </TableCell>
                  <TableCell>{v.personaLabel}</TableCell>
                  <TableCell>{v.heroHook}</TableCell>
                  <TableCell>
                    {v.primaryCta}
                    <br />
                    <Typography variant="caption">{v.conversionGate}</Typography>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>
      ) : null}
    </Stack>
  );
}
