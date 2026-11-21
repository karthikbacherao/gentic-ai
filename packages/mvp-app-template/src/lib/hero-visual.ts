export type HeroVisualSpec = {
  monogram: string;
  gradientFrom: string;
  gradientVia: string;
  gradientTo: string;
  accent: string;
  orbA: string;
  orbB: string;
};

function hashSeed(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const PALETTES: Array<Omit<HeroVisualSpec, 'monogram'>> = [
  {
    gradientFrom: '#0f172a',
    gradientVia: '#134e4a',
    gradientTo: '#0ea5e9',
    accent: '#5eead4',
    orbA: 'rgba(94, 234, 212, 0.35)',
    orbB: 'rgba(14, 165, 233, 0.28)',
  },
  {
    gradientFrom: '#111827',
    gradientVia: '#1e3a5f',
    gradientTo: '#38bdf8',
    accent: '#7dd3fc',
    orbA: 'rgba(56, 189, 248, 0.32)',
    orbB: 'rgba(148, 163, 184, 0.22)',
  },
  {
    gradientFrom: '#0c1b16',
    gradientVia: '#14532d',
    gradientTo: '#34d399',
    accent: '#6ee7b7',
    orbA: 'rgba(52, 211, 153, 0.32)',
    orbB: 'rgba(16, 185, 129, 0.22)',
  },
];

export function buildHeroVisualSpec(seed: string): HeroVisualSpec {
  const cleaned = seed.replace(/\s+/g, ' ').trim() || 'Beta';
  const words = cleaned.split(/[\s\-_/]+/).filter(Boolean);
  const monogram =
    (words[0]?.[0] || 'B').toUpperCase() + (words[1]?.[0] || words[0]?.[1] || 'W').toUpperCase();
  const palette = PALETTES[hashSeed(cleaned) % PALETTES.length];
  return { monogram, ...palette };
}
