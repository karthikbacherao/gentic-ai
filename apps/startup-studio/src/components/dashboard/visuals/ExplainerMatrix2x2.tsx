'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { ChartsReferenceLine } from '@mui/x-charts/ChartsReferenceLine';
import { ChartsText } from '@mui/x-charts/ChartsText';
import { ScatterChart } from '@mui/x-charts/ScatterChart';
import { useXScale, useYScale } from '@mui/x-charts/hooks';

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

/** Centroid of each quadrant in [0,100] space: TL, TR, BL, BR. */
const QUADRANT_POINTS = [
  { x: 25, y: 75 },
  { x: 75, y: 75 },
  { x: 25, y: 25 },
  { x: 75, y: 25 },
] as const;

/** Soft fill bounds for each quadrant (data space). */
const QUADRANT_BOUNDS = [
  { x0: 0, x1: 50, y0: 50, y1: 100 },
  { x0: 50, x1: 100, y0: 50, y1: 100 },
  { x0: 0, x1: 50, y0: 0, y1: 50 },
  { x0: 50, x1: 100, y0: 0, y1: 50 },
] as const;

function QuadrantOverlays({
  cells,
  highlightQuadrantId,
}: {
  cells: Quadrant[];
  highlightQuadrantId?: string;
}) {
  const xScale = useXScale();
  const yScale = useYScale();

  return (
    <g aria-hidden>
      {cells.map((cell, index) => {
        const bounds = QUADRANT_BOUNDS[index];
        const point = QUADRANT_POINTS[index];
        const selected = cell.id === highlightQuadrantId;
        const x0 = Number(xScale(bounds.x0));
        const x1 = Number(xScale(bounds.x1));
        const y0 = Number(yScale(bounds.y0));
        const y1 = Number(yScale(bounds.y1));
        const left = Math.min(x0, x1);
        const top = Math.min(y0, y1);
        const width = Math.abs(x1 - x0);
        const height = Math.abs(y1 - y0);
        const labelX = Number(xScale(point.x));
        // Sit the label above the marker so text stays readable.
        const labelY = Number(yScale(point.y)) - (selected ? 28 : 22);
        const lines = [cell.title, cell.blurb].filter(Boolean).join('\n');

        return (
          <g key={cell.id}>
            <rect
              x={left}
              y={top}
              width={width}
              height={height}
              fill={selected ? 'rgba(99, 102, 241, 0.12)' : 'rgba(148, 163, 184, 0.06)'}
              stroke={selected ? '#6366f1' : 'transparent'}
              strokeWidth={selected ? 2 : 0}
            />
            <ChartsText
              x={labelX}
              y={labelY}
              text={lines}
              style={{
                fontSize: selected ? 13 : 12,
                fontWeight: selected ? 700 : 600,
                fill: selected ? '#4338ca' : '#334155',
                textAnchor: 'middle',
                dominantBaseline: 'auto',
                lineHeight: 1.25,
              }}
            />
            {selected ? (
              <ChartsText
                x={labelX}
                y={Number(yScale(point.y)) + 30}
                text="Your position"
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  fill: '#6366f1',
                  textAnchor: 'middle',
                  dominantBaseline: 'hanging',
                }}
              />
            ) : null}
          </g>
        );
      })}
    </g>
  );
}

export function ExplainerMatrix2x2({
  id,
  ariaLabel,
  caption,
  xLabel = 'Scale / valuation →',
  yLabel = 'Control ↑',
  quadrants = DEFAULT_QUADRANTS,
  highlightQuadrantId,
}: Props) {
  const cells = React.useMemo(() => {
    const next = [...quadrants.slice(0, 4)];
    while (next.length < 4) {
      next.push({ id: `empty-${next.length}`, title: '—' });
    }
    return next;
  }, [quadrants]);

  const seriesPoints = cells.map((cell, index) => ({
    id: cell.id,
    x: QUADRANT_POINTS[index].x,
    y: QUADRANT_POINTS[index].y,
    title: cell.title,
  }));

  const otherPoints = seriesPoints.filter((point) => point.id !== highlightQuadrantId);
  const highlightPoint = seriesPoints.find((point) => point.id === highlightQuadrantId) ?? null;

  const cleanAxisLabel = (label: string) => label.replace(/[→↑]/g, '').trim();

  return (
    <Box id={id} role="img" aria-label={ariaLabel} sx={{ width: '100%', maxWidth: 760 }}>
      <ScatterChart
        height={480}
        grid={{ vertical: true, horizontal: true }}
        hideLegend
        margin={{ top: 36, right: 36, bottom: 64, left: 84 }}
        xAxis={[
          {
            id: 'scale',
            min: 0,
            max: 100,
            label: cleanAxisLabel(xLabel),
            tickNumber: 2,
            valueFormatter: (value: number | null) => {
              if (value == null) return '';
              if (value <= 0) return 'Lower scale';
              if (value >= 100) return 'Higher scale';
              return '';
            },
          },
        ]}
        yAxis={[
          {
            id: 'control',
            min: 0,
            max: 100,
            label: cleanAxisLabel(yLabel),
            tickNumber: 2,
            valueFormatter: (value: number | null) => {
              if (value == null) return '';
              if (value <= 0) return 'Lower control';
              if (value >= 100) return 'Higher control';
              return '';
            },
          },
        ]}
        series={[
          {
            id: 'quadrants',
            label: 'Other quadrants',
            markerSize: 10,
            color: '#94a3b8',
            data: otherPoints.map((point) => ({
              id: point.id,
              x: point.x,
              y: point.y,
            })),
            valueFormatter: (_value, context) =>
              otherPoints[context.dataIndex]?.title || 'Quadrant',
          },
          ...(highlightPoint
            ? [
                {
                  id: 'selected',
                  label: 'Your position',
                  markerSize: 18,
                  color: '#6366f1',
                  data: [
                    {
                      id: highlightPoint.id,
                      x: highlightPoint.x,
                      y: highlightPoint.y,
                    },
                  ],
                  valueFormatter: () => highlightPoint.title,
                },
              ]
            : []),
        ]}
        slotProps={{
          tooltip: { trigger: 'item' },
        }}
      >
        <QuadrantOverlays cells={cells} highlightQuadrantId={highlightQuadrantId} />
        <ChartsReferenceLine
          x={50}
          label="Higher scale →"
          labelAlign="end"
          spacing={{ x: 8, y: 10 }}
          labelStyle={{ fontSize: 11, fill: '#475569', fontWeight: 600 }}
          lineStyle={{ stroke: '#64748b', strokeDasharray: '6 4', strokeWidth: 1.5 }}
        />
        <ChartsReferenceLine
          y={50}
          label="Higher control ↑"
          labelAlign="end"
          spacing={{ x: 10, y: 8 }}
          labelStyle={{ fontSize: 11, fill: '#475569', fontWeight: 600 }}
          lineStyle={{ stroke: '#64748b', strokeDasharray: '6 4', strokeWidth: 1.5 }}
        />
      </ScatterChart>

      {caption ? (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          {caption}
        </Typography>
      ) : null}
    </Box>
  );
}
