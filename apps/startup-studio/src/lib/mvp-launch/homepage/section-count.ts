/** Complexity → homepage section count (incl. final CTA). */
export function targetSectionCount(input: {
  mustHaveCount: number;
  journeyCount: number;
}): 5 | 6 | 7 | 8 | 9 {
  const score = input.mustHaveCount + input.journeyCount;
  if (score <= 5) return 5;
  if (score <= 7) return 6;
  if (score <= 9) return 7;
  if (score <= 11) return 8;
  return 9;
}
