'use client';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import type { Phase5Master } from '@/lib/hypothesis/artifacts/phase5-master-schema';
import type { RatDraft } from '@/lib/hypothesis/artifacts/rat-schema';

type Props = {
  master: Phase5Master | null;
  draft: RatDraft;
};

const cellWrap = {
  whiteSpace: 'pre-wrap' as const,
  wordBreak: 'break-word' as const,
  verticalAlign: 'top' as const,
};

export function RatReport({ master, draft }: Props) {
  const topIds = master?.top3AssumptionIds || draft.top3AssumptionIds;
  const assumptions = master?.assumptions || draft.assumptions;

  return (
    <Stack spacing={3}>
      <Alert severity="success">
        Phase 5 locked. Pretotyping unlocked. IDE remains locked.
      </Alert>

      {master ? (
        <Paper variant="outlined" sx={{ p: 2.5, bgcolor: 'action.hover' }}>
          <Typography variant="overline" color="text.secondary">
            Pathways locked
          </Typography>
          <Typography variant="h6" fontWeight={800}>
            {master.selectedPathways.hypothesisPathwayId}
          </Typography>
          <Typography color="text.secondary">
            {master.selectedPathways.businessPathwayId}
          </Typography>
          {master.phase6Handoff.xyz ? (
            <Box sx={{ mt: 2, p: 2, bgcolor: 'background.paper', borderRadius: 1 }}>
              <Typography variant="subtitle2" fontWeight={700} gutterBottom>
                Hypothesis carried into Phase 6
              </Typography>
              <Typography fontWeight={700}>{master.phase6Handoff.xyz.solutionMechanism}</Typography>
              <Typography variant="body2" sx={{ mt: 1 }}>
                XYZ: ≥{master.phase6Handoff.xyz.xyzPrediction.visitorConversionPercent}% convert; ≥
                {master.phase6Handoff.xyz.xyzPrediction.minPaidDepositsOrLois} × $
                {master.phase6Handoff.xyz.xyzPrediction.depositAmountUsd} deposits
              </Typography>
            </Box>
          ) : null}
        </Paper>
      ) : null}

      <Box>
        <Typography variant="subtitle1" fontWeight={700} gutterBottom>
          Top 3 Riskiest Assumption Tests (Phase 6 experiments)
        </Typography>
        <TableContainer
          component={Paper}
          variant="outlined"
          sx={{ maxWidth: '100%', overflowX: 'auto' }}
        >
          <Table size="small" sx={{ minWidth: 640, tableLayout: 'fixed' }}>
            <TableHead>
              <TableRow>
                <TableCell width={40}>#</TableCell>
                <TableCell width={72}>ID</TableCell>
                <TableCell width={88}>Category</TableCell>
                <TableCell width="24%">Assumption</TableCell>
                <TableCell width="22%">Experiment</TableCell>
                <TableCell width="18%">Pass criteria</TableCell>
                <TableCell width={120}>Instrument</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {topIds.map((id, i) => {
                const a = assumptions.find((x) => x.id === id);
                if (!a) return null;
                return (
                  <TableRow key={id}>
                    <TableCell>{i + 1}</TableCell>
                    <TableCell sx={cellWrap}>{a.id}</TableCell>
                    <TableCell sx={cellWrap}>{a.category}</TableCell>
                    <TableCell sx={cellWrap}>{a.statement}</TableCell>
                    <TableCell sx={cellWrap}>{a.phase6Experiment}</TableCell>
                    <TableCell sx={cellWrap}>{a.passFailCriterion}</TableCell>
                    <TableCell sx={cellWrap}>{a.suggestedPhase6Instrument}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>

      <Box>
        <Typography variant="subtitle1" fontWeight={700} gutterBottom>
          Full RAT ledger
        </Typography>
        <TableContainer
          component={Paper}
          variant="outlined"
          sx={{ maxWidth: '100%', overflowX: 'auto' }}
        >
          <Table size="small" sx={{ minWidth: 640, tableLayout: 'fixed' }}>
            <TableHead>
              <TableRow>
                <TableCell width={72}>ID</TableCell>
                <TableCell width={88}>Risk</TableCell>
                <TableCell width="28%">Assumption</TableCell>
                <TableCell width="28%">Why it matters</TableCell>
                <TableCell width={72}>Score</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {assumptions.map((a) => (
                <TableRow key={a.id}>
                  <TableCell sx={cellWrap}>{a.id}</TableCell>
                  <TableCell sx={cellWrap}>{a.riskLevel}</TableCell>
                  <TableCell sx={cellWrap}>{a.statement}</TableCell>
                  <TableCell sx={cellWrap}>{a.whyItMatters}</TableCell>
                  <TableCell>{a.riskScore}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>

      {master?.stageGateVerdict.criteria?.length ? (
        <Box>
          <Typography variant="subtitle1" fontWeight={700} gutterBottom>
            Exit gate
          </Typography>
          <Stack spacing={1}>
            {master.stageGateVerdict.criteria.map((c) => (
              <Alert key={c.id} severity={c.passed ? 'success' : 'warning'}>
                <strong>{c.label}</strong> — {c.actual} (need {c.required})
              </Alert>
            ))}
          </Stack>
        </Box>
      ) : null}
    </Stack>
  );
}
