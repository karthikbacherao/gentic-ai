/* eslint-disable @typescript-eslint/no-explicit-any */
// Polyfill AbortSignal.any for environments that don't support it
// See: https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/any
// Trigger.dev worker may rely on this API.
(() => {
  try {
    const g: any = globalThis as any
    const AbortSignalRef: any = g.AbortSignal
    if (AbortSignalRef && typeof AbortSignalRef.any !== 'function') {
      AbortSignalRef.any = function any(signals: AbortSignal[]) {
        const controller = new AbortController()
        const onAbort = () => controller.abort()
        for (const signal of signals) {
          if (!signal) continue
          if (signal.aborted) {
            controller.abort()
            break
          }
          signal.addEventListener('abort', onAbort, { once: true })
        }
        return controller.signal
      }
    }
  } catch (_) {
    // ignore
  }
})()


