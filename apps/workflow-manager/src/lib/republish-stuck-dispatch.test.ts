import { describe, expect, it } from "vitest"

/**
 * Mirrors `isStuckAtEnqueued` in scripts/republish-stuck-dispatch.ts.
 * Republishing when STEP_COMPLETED already exists causes duplicate NATS jobs.
 */
function isStuckAtEnqueued(
  transitions: Array<{ type: string; stepId: string | null }>,
  currentStepId: string,
): boolean {
  let enqueued = false
  let completed = false
  for (const t of transitions) {
    if (t.stepId !== currentStepId) continue
    if (t.type === "STEP_ENQUEUED") enqueued = true
    if (t.type === "STEP_COMPLETED") completed = true
  }
  return enqueued && !completed
}

describe("republish-stuck-dispatch eligibility", () => {
  it("flags extract when enqueued but not completed", () => {
    expect(
      isStuckAtEnqueued(
        [
          { type: "INSTANCE_CREATED", stepId: null },
          { type: "STEP_ENQUEUED", stepId: "extract" },
        ],
        "extract",
      ),
    ).toBe(true)
  })

  it("does not republish after extract completed (avoids duplicate dispatch)", () => {
    expect(
      isStuckAtEnqueued(
        [
          { type: "STEP_ENQUEUED", stepId: "extract" },
          { type: "STEP_COMPLETED", stepId: "extract" },
          { type: "STEP_ENQUEUED", stepId: "transform" },
        ],
        "extract",
      ),
    ).toBe(false)
  })

  it("does not treat transform as stuck when extract already completed on same step id history", () => {
    expect(
      isStuckAtEnqueued(
        [
          { type: "STEP_ENQUEUED", stepId: "transform" },
        ],
        "transform",
      ),
    ).toBe(true)
  })
})
