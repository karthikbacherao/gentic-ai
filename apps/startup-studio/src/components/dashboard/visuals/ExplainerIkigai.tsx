'use client';

import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

type Props = {
  id: string;
  ariaLabel: string;
  caption?: string;
};

const CIRCLES = [
  { label: 'Love', color: 'rgba(59,130,246,0.25)', x: 70, y: 70 },
  { label: 'Great at', color: 'rgba(16,185,129,0.25)', x: 130, y: 70 },
  { label: 'World needs', color: 'rgba(245,158,11,0.25)', x: 70, y: 130 },
  { label: 'Paid for', color: 'rgba(239,68,68,0.2)', x: 130, y: 130 },
];

export function ExplainerIkigai({ id, ariaLabel, caption }: Props) {
  return (
    <Box id={id} role="img" aria-label={ariaLabel} sx={{ width: '100%', maxWidth: 280 }}>
      <svg width="100%" viewBox="0 0 200 200" aria-hidden>
        {CIRCLES.map((c) => (
          <g key={c.label}>
            <circle cx={c.x} cy={c.y} r={55} fill={c.color} stroke="#94a3b8" />
            <text x={c.x} y={c.y} textAnchor="middle" dominantBaseline="middle" fontSize="11" fill="#334155">
              {c.label}
            </text>
          </g>
        ))}
        <text x="100" y="100" textAnchor="middle" dominantBaseline="middle" fontSize="10" fontWeight="700" fill="#6366f1">
          Ikigai
        </text>
      </svg>
      {caption ? (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          {caption}
        </Typography>
      ) : null}
    </Box>
  );
}
