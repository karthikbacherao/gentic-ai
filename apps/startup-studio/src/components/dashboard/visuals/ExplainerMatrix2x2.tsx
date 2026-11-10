'use client';

import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

type Quadrant = { id: string; title: string; blurb?: string };

type Props = {
  id: string;
  ariaLabel: string;
  caption?: string;
  xLabel?: string;
  yLabel?: string;
  quadrants?: Quadrant[];
  highlightQuadrantId?: string;
};

const DEFAULT_QUADRANTS: Quadrant[] = [
  { id: 'autonomy', title: 'Autonomy Asset', blurb: 'King focus' },
  { id: 'titan', title: 'Venture Titan', blurb: 'Rare ideal' },
  { id: 'trap', title: 'Misaligned Trap', blurb: 'Low scale' },
  { id: 'rich', title: 'Wealth Maximizer', blurb: 'Rich focus' },
];

export function ExplainerMatrix2x2({
  id,
  ariaLabel,
  caption,
  xLabel = 'Scale / valuation →',
  yLabel = 'Control ↑',
  quadrants = DEFAULT_QUADRANTS,
  highlightQuadrantId,
}: Props) {
  const cells = quadrants.slice(0, 4);
  return (
    <Box id={id} role="img" aria-label={ariaLabel} sx={{ width: '100%', maxWidth: 480 }}>
      <Typography variant="caption" color="text.secondary" sx={{ mb: 0.5, display: 'block' }}>
        {yLabel}
      </Typography>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 1,
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 2,
          p: 1,
          bgcolor: 'grey.50',
        }}
      >
        {cells.map((cell) => {
          const highlighted = highlightQuadrantId === cell.id;
          return (
            <Box
              key={cell.id}
              sx={{
                p: 1.5,
                minHeight: 88,
                borderRadius: 1.5,
                border: '1px solid',
                borderColor: highlighted ? 'primary.main' : 'divider',
                bgcolor: highlighted ? 'rgba(99, 102, 241, 0.08)' : 'background.paper',
              }}
            >
              <Typography variant="subtitle2" fontWeight={700}>
                {cell.title}
              </Typography>
              {cell.blurb ? (
                <Typography variant="caption" color="text.secondary">
                  {cell.blurb}
                </Typography>
              ) : null}
            </Box>
          );
        })}
      </Box>
      <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
        {xLabel}
      </Typography>
      {caption ? (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          {caption}
        </Typography>
      ) : null}
    </Box>
  );
}
