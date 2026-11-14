'use client';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { businessPathwayCms } from '@/cms/hypothesis';
import {
  MAURYA_BLOCK_ORDER,
  type LeanCanvasDraft,
  type Stage52LeanCanvas,
} from '@/lib/hypothesis/artifacts/lean-canvas-schema';
import { CANVAS_FRAME, ZONE_BY_KEY, ZONE_STYLES } from './lean-canvas-zone-styles';

type Props = {
  draft: LeanCanvasDraft | Stage52LeanCanvas;
};

export function CanvasReport({ draft }: Props) {
  const meta = businessPathwayCms[draft.businessPathwayId];

  return (
    <Stack spacing={3}>
      <Alert severity="success">Business model locked ({meta.label}).</Alert>

      {draft.businessPathwayId === 'B1_lean_canvas_nfx' && draft.b1 ? (
        <>
          <Box
            sx={{
              display: 'grid',
              gap: 1,
              p: 1.5,
              borderRadius: 1.5,
              bgcolor: CANVAS_FRAME.bgcolor,
              border: '1px solid',
              borderColor: CANVAS_FRAME.borderColor,
              gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: '1fr 1fr 1fr' },
            }}
          >
            {MAURYA_BLOCK_ORDER.map((key) => {
              const block = draft.b1?.blocks.find((b) => b.key === key);
              if (!block) return null;
              const tone = ZONE_STYLES[ZONE_BY_KEY[key]];
              return (
                <Paper
                  key={key}
                  variant="outlined"
                  sx={{
                    p: 1.5,
                    bgcolor: tone.bgcolor,
                    borderColor: tone.borderColor,
                  }}
                >
                  <Typography
                    variant="subtitle2"
                    fontWeight={700}
                    gutterBottom
                    sx={{ color: tone.titleColor }}
                  >
                    {block.title}
                  </Typography>
                  <Typography
                    variant="body2"
                    sx={{
                      whiteSpace: 'pre-wrap',
                      color: tone.bodyColor,
                    }}
                  >
                    {block.bodyMarkdown}
                  </Typography>
                </Paper>
              );
            })}
          </Box>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
            <Paper
              variant="outlined"
              sx={{
                p: 2,
                flex: 1,
                bgcolor: CANVAS_FRAME.bgcolor,
                borderColor: CANVAS_FRAME.borderColor,
              }}
            >
              <Typography
                variant="subtitle1"
                fontWeight={700}
                gutterBottom
                sx={{ color: CANVAS_FRAME.textColor }}
              >
                Immediate moats
              </Typography>
              <ul style={{ margin: 0, paddingLeft: 18 }}>
                {draft.b1.moats.immediate.map((m) => (
                  <li key={m}>
                    <Typography variant="body2">{m}</Typography>
                  </li>
                ))}
              </ul>
            </Paper>
            <Paper
              variant="outlined"
              sx={{
                p: 2,
                flex: 1,
                bgcolor: CANVAS_FRAME.bgcolor,
                borderColor: CANVAS_FRAME.borderColor,
              }}
            >
              <Typography
                variant="subtitle1"
                fontWeight={700}
                gutterBottom
                sx={{ color: CANVAS_FRAME.textColor }}
              >
                Long-run moats
              </Typography>
              <ul style={{ margin: 0, paddingLeft: 18 }}>
                {draft.b1.moats.longRun.map((m) => (
                  <li key={m}>
                    <Typography variant="body2">{m}</Typography>
                  </li>
                ))}
              </ul>
            </Paper>
          </Stack>
        </>
      ) : null}

      {draft.businessPathwayId === 'B2_osterwalder_bmc' && draft.b2 ? (
        <Stack spacing={1.5}>
          {Object.entries(draft.b2).map(([k, v]) => (
            <Paper key={k} variant="outlined" sx={{ p: 1.5 }}>
              <Typography variant="subtitle2" fontWeight={700}>
                {k}
              </Typography>
              <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
                {v}
              </Typography>
            </Paper>
          ))}
        </Stack>
      ) : null}

      {draft.businessPathwayId === 'B3_sequoia_unit_econ' && draft.b3 ? (
        <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography sx={{ whiteSpace: 'pre-wrap' }}>{draft.b3.tamNarrative}</Typography>
          <Typography sx={{ mt: 1 }}>
            NDR {draft.b3.ndrTargetPercent}% · CAC payback {draft.b3.cacPaybackMonths} mo · Gross
            margin {draft.b3.grossMarginTargetPercent}%
            {draft.b3.year1SomArrUsd
              ? ` · Year-1 SOM $${draft.b3.year1SomArrUsd.toLocaleString('en-US')}`
              : ''}
          </Typography>
          <Typography sx={{ mt: 1, whiteSpace: 'pre-wrap' }}>{draft.b3.pathTo100mArr}</Typography>
        </Paper>
      ) : null}

      {draft.businessPathwayId === 'B4_yc_default_alive' && draft.b4 ? (
        <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography>
            Burn ${draft.b4.monthlyBurnUsd}/mo · WoW {draft.b4.wowGrowthPercent}% · Ramen in{' '}
            {draft.b4.monthsToRamen} months · Runway {draft.b4.personalRunwayMonths} months · Ramen
            target ${draft.b4.ramenRevenueTargetUsd}/mo
          </Typography>
          {draft.b4.notes ? (
            <Typography sx={{ mt: 1, whiteSpace: 'pre-wrap' }}>{draft.b4.notes}</Typography>
          ) : null}
        </Paper>
      ) : null}
    </Stack>
  );
}
