'use client';

import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

type Axis = { id: string; label: string };

type Props = {
  id: string;
  ariaLabel: string;
  caption?: string;
  axes?: Axis[];
  values?: number[];
};

const DEFAULT_AXES: Axis[] = [
  { id: 'tech', label: 'Tech' },
  { id: 'domain', label: 'Domain' },
  { id: 'gtm', label: 'GTM' },
  { id: 'trend', label: 'Trend' },
  { id: 'mission', label: 'Mission' },
];

export function ExplainerRadar({
  id,
  ariaLabel,
  caption,
  axes = DEFAULT_AXES,
  values,
}: Props) {
  const n = axes.length;
  const size = 220;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 80;
  const pts = axes.map((_, i) => {
    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    const v = values?.[i] != null ? Math.min(1, Math.max(0, values[i])) : 0.35;
    return [cx + Math.cos(angle) * radius * v, cy + Math.sin(angle) * radius * v] as const;
  });
  const polygon = pts.map((p) => p.join(',')).join(' ');

  return (
    <Box id={id} role="img" aria-label={ariaLabel} sx={{ width: '100%', maxWidth: 280 }}>
      <svg width="100%" viewBox={`0 0 ${size} ${size}`} aria-hidden>
        <circle cx={cx} cy={cy} r={radius} fill="none" stroke="#d0d4d9" />
        <circle cx={cx} cy={cy} r={radius * 0.66} fill="none" stroke="#e8eaed" />
        <circle cx={cx} cy={cy} r={radius * 0.33} fill="none" stroke="#e8eaed" />
        {axes.map((_, i) => {
          const angle = -Math.PI / 2 + (i * 2 * Math.PI) / n;
          return (
            <line
              key={axes[i].id}
              x1={cx}
              y1={cy}
              x2={cx + Math.cos(angle) * radius}
              y2={cy + Math.sin(angle) * radius}
              stroke="#d0d4d9"
            />
          );
        })}
        <polygon points={polygon} fill="rgba(99,102,241,0.2)" stroke="#6366f1" strokeWidth="2" />
      </svg>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1 }}>
        {axes.map((axis) => (
          <Typography key={axis.id} variant="caption" color="text.secondary">
            {axis.label}
          </Typography>
        ))}
      </Box>
      {caption ? (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          {caption}
        </Typography>
      ) : null}
    </Box>
  );
}
