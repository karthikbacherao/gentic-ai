/**
 * Shared Live API setup flags for session resumption + context compression.
 */

export type LiveSessionContinuityFlags = {
  enableSessionResumption?: boolean;
  resumptionHandle?: string;
  enableContextWindowCompression?: boolean;
};

/** Mutates `setup` with sessionResumption / contextWindowCompression when enabled. */
export function applyLiveSessionContinuityToSetup(
  setup: Record<string, unknown>,
  flags: LiveSessionContinuityFlags,
): void {
  if (flags.enableSessionResumption) {
    setup.sessionResumption = flags.resumptionHandle
      ? { handle: flags.resumptionHandle }
      : {};
  }
  if (flags.enableContextWindowCompression) {
    setup.contextWindowCompression = {
      slidingWindow: {},
    };
  }
}
