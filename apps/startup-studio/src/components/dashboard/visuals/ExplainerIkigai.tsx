'use client';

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

type Props = {
  id: string;
  ariaLabel: string;
  caption?: string;
};

/**
 * Classic four-circle Ikigai map (not a pie): overlaps show how love, skill,
 * need, and pay combine into passion / mission / profession / vocation → ikigai.
 */
const CIRCLES = [
  { id: 'love', label: 'What you\nlove', cx: 150, cy: 118, fill: 'rgba(59,130,246,0.28)', stroke: '#3b82f6' },
  { id: 'great', label: 'What you are\ngreat at', cx: 230, cy: 118, fill: 'rgba(16,185,129,0.28)', stroke: '#10b981' },
  { id: 'world', label: 'What the\nworld needs', cx: 150, cy: 198, fill: 'rgba(245,158,11,0.28)', stroke: '#f59e0b' },
  { id: 'paid', label: 'What you can\nbe paid for', cx: 230, cy: 198, fill: 'rgba(239,68,68,0.22)', stroke: '#ef4444' },
] as const;

const INTERSECTIONS = [
  { id: 'passion', label: 'Passion', x: 190, y: 92 },
  { id: 'mission', label: 'Mission', x: 118, y: 158 },
  { id: 'profession', label: 'Profession', x: 262, y: 158 },
  { id: 'vocation', label: 'Vocation', x: 190, y: 224 },
] as const;

const FACTOR_ROWS = [
  {
    id: 'love',
    factor: 'Love',
    meaning: 'Problems and work that energize you',
    overlaps: 'Passion · Mission',
  },
  {
    id: 'great',
    factor: 'Great at',
    meaning: 'Skills you can compound into leverage',
    overlaps: 'Passion · Profession',
  },
  {
    id: 'world',
    factor: 'World needs',
    meaning: 'Demand / pull from a real buyer',
    overlaps: 'Mission · Vocation',
  },
  {
    id: 'paid',
    factor: 'Paid for',
    meaning: 'Willingness to pay / monetizable wedge',
    overlaps: 'Profession · Vocation',
  },
] as const;

export function ExplainerIkigai({ id, ariaLabel, caption }: Props) {
  return (
    <Box id={id} sx={{ width: '100%', maxWidth: 720 }}>
      <Box
        role="img"
        aria-label={ariaLabel}
        sx={{
          width: '100%',
          maxWidth: 540,
          mx: 'auto',
          mb: 2,
        }}
      >
        <svg viewBox="0 0 380 320" width="100%" aria-hidden>
          <defs>
            <filter id={`${id}-soft`} x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="1" stdDeviation="1.5" floodOpacity="0.12" />
            </filter>
          </defs>

          {CIRCLES.map((circle) => (
            <g key={circle.id} filter={`url(#${id}-soft)`}>
              <circle
                cx={circle.cx}
                cy={circle.cy}
                r={88}
                fill={circle.fill}
                stroke={circle.stroke}
                strokeWidth={2}
              />
              {circle.label.split('\n').map((line, lineIndex) => (
                <text
                  key={`${circle.id}-${lineIndex}`}
                  x={
                    circle.id === 'love' || circle.id === 'world'
                      ? circle.cx - 52
                      : circle.cx + 52
                  }
                  y={
                    circle.id === 'love' || circle.id === 'great'
                      ? circle.cy - 48 + lineIndex * 14
                      : circle.cy + 48 + lineIndex * 14
                  }
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="700"
                  fill="#0f172a"
                >
                  {line}
                </text>
              ))}
            </g>
          ))}

          {INTERSECTIONS.map((item) => (
            <text
              key={item.id}
              x={item.x}
              y={item.y}
              textAnchor="middle"
              fontSize="10"
              fontWeight="600"
              fill="#475569"
            >
              {item.label}
            </text>
          ))}

          <circle cx="190" cy="158" r="28" fill="rgba(99,102,241,0.18)" stroke="#6366f1" strokeWidth={2} />
          <text
            x="190"
            y="162"
            textAnchor="middle"
            fontSize="12"
            fontWeight="800"
            fill="#4338ca"
          >
            Ikigai
          </text>
        </svg>
      </Box>

      <TableContainer component={Paper} variant="outlined">
        <Table size="small" aria-label="Ikigai factor meanings">
          <TableHead>
            <TableRow>
              <TableCell sx={{ fontWeight: 700 }}>Factor</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>What it means for founders</TableCell>
              <TableCell sx={{ fontWeight: 700, display: { xs: 'none', sm: 'table-cell' } }}>
                Feeds
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {FACTOR_ROWS.map((row) => (
              <TableRow key={row.id} id={`${id}-row-${row.id}`} hover>
                <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{row.factor}</TableCell>
                <TableCell>{row.meaning}</TableCell>
                <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' }, color: 'text.secondary' }}>
                  {row.overlaps}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Stack spacing={0.5} sx={{ mt: 1.5 }}>
        <Typography variant="caption" color="text.secondary">
          Overlaps: Passion = love ∩ skill · Mission = love ∩ need · Profession = skill ∩ pay ·
          Vocation = need ∩ pay · <strong>Ikigai</strong> = all four.
        </Typography>
        {caption ? (
          <Typography variant="body2" color="text.secondary">
            {caption}
          </Typography>
        ) : null}
      </Stack>
    </Box>
  );
}
