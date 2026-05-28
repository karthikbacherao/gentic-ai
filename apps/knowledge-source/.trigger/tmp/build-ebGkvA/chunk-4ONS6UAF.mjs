import {
  init_esm
} from "./chunk-D2EOVFY5.mjs";

// src/jobs/polyfills.ts
init_esm();
(() => {
  try {
    const g = globalThis;
    const AbortSignalRef = g.AbortSignal;
    if (AbortSignalRef && typeof AbortSignalRef.any !== "function") {
      AbortSignalRef.any = function any(signals) {
        const controller = new AbortController();
        const onAbort = () => controller.abort();
        for (const signal of signals) {
          if (!signal) continue;
          if (signal.aborted) {
            controller.abort();
            break;
          }
          signal.addEventListener("abort", onAbort, { once: true });
        }
        return controller.signal;
      };
    }
  } catch (_) {
  }
})();
//# sourceMappingURL=chunk-4ONS6UAF.mjs.map
