/** Buyer-class → ACV floor (USD). Prosumer is blocked via disqualify paths, not a usable floor. */
export function resolveAcvFloor(buyerClass: string | undefined | null): number {
  switch (buyerClass) {
    case 'enterprise':
      return 50_000;
    case 'mid_market':
      return 10_000;
    case 'smb':
      return 5_000;
    case 'prosumer_developer':
      return 5_000;
    default:
      return 10_000;
  }
}
