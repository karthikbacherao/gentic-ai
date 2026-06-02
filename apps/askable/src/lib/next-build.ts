/** True while `next build` is collecting/generating pages (no live Redis/DB expected). */
export function isNextProductionBuild(): boolean {
  return (
    process.env.NEXT_PHASE === `phase-production-build` ||
    process.env.NEXT_PHASE === `phase-production-optimize`
  );
}
