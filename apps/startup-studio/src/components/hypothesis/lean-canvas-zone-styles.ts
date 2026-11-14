import type { CanvasBlockKey } from '@/lib/hypothesis/artifacts/lean-canvas-schema';

/**
 * Lean Canvas pastel zones (Maurya layout):
 * left product · center UVP · right market · bottom cost/revenue.
 */
export type CanvasZone =
  | 'left'
  | 'center'
  | 'right'
  | 'bottomLeft'
  | 'bottomRight';

export type ZoneTone = {
  bgcolor: string;
  bgcolorActive: string;
  borderColor: string;
  titleColor: string;
  bodyColor: string;
  chipBorder: string;
};

export const ZONE_BY_KEY: Record<CanvasBlockKey, CanvasZone> = {
  problem: 'left',
  solution: 'left',
  keyMetrics: 'left',
  uniqueValueProposition: 'center',
  unfairAdvantage: 'right',
  customerSegments: 'right',
  channels: 'right',
  costStructure: 'bottomLeft',
  revenueStreams: 'bottomRight',
};

/** Soft Periwinkle / Warm Lavender / Mint Sage / Blush Coral / Soft Buttercream. */
export const ZONE_STYLES: Record<CanvasZone, ZoneTone> = {
  left: {
    bgcolor: '#EEF4FF',
    bgcolorActive: '#E0EBFF',
    borderColor: '#B8D0FA',
    titleColor: '#1E3A5F',
    bodyColor: '#1E3A5F',
    chipBorder: '#B8D0FA',
  },
  center: {
    bgcolor: '#F4EEFF',
    bgcolorActive: '#EBE0FF',
    borderColor: '#D1BDFB',
    titleColor: '#36215E',
    bodyColor: '#36215E',
    chipBorder: '#D1BDFB',
  },
  right: {
    bgcolor: '#ECF9F2',
    bgcolorActive: '#DDF3E8',
    borderColor: '#AEE3C6',
    titleColor: '#17462E',
    bodyColor: '#17462E',
    chipBorder: '#AEE3C6',
  },
  bottomLeft: {
    bgcolor: '#FFF0EE',
    bgcolorActive: '#FFE4E0',
    borderColor: '#F8C2BC',
    titleColor: '#5E231D',
    bodyColor: '#5E231D',
    chipBorder: '#F8C2BC',
  },
  bottomRight: {
    bgcolor: '#FFF9E6',
    bgcolorActive: '#FFF3CC',
    borderColor: '#F5DC93',
    titleColor: '#57410B',
    bodyColor: '#57410B',
    chipBorder: '#F5DC93',
  },
};

/** Canvas frame, grid lines, and nested sub-boxes (Warm Alabaster). */
export const CANVAS_FRAME = {
  bgcolor: '#FAF9F6',
  borderColor: '#DCD9D0',
  textColor: '#2D2D2A',
} as const;
