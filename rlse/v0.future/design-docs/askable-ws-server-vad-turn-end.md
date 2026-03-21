# Askable WS Server — VAD-Driven User Turn End

## Feature ID
`AS-WS-3-8`

## Feature Name
Improved barge-in behavior and speaker voice isolation

## Problem Statement
In noisy environments, the Askable WS server can prematurely end a user's turn (sending `realtimeInput.audioStreamEnd` too early). This can cause:
- truncated user utterances / mid-sentence cutoffs
- incorrect turn segmentation and delayed or missed agent responses

## Objective
When server-side VAD is enabled, make “end of user turn” deterministic by relying on VAD-emitted markers (not time-based silence heuristics).

## Proposed / Implemented Behavior (VAD Mode)
When `serverVadEnabled` is enabled for the session:
- Disable the proxy’s time-based silence timer that sends `realtimeInput.audioStreamEnd`.
- Use VAD’s `realtimeInput.audioStreamEnd` (emitted by `server-vad.js`) to:
  - send `type: "silence_detected"` to the widget (UI transition / recording state)
  - start the existing “no agent response after silence” disconnect timer (disconnect if Gemini/agent does not respond in time)

## Why This Improves Noisy Interruption / Barge-in
- VAD uses adaptive RMS thresholds + hysteresis + debounced start/end rather than a single fixed wall-clock silence window.
- Barge-in correctness improves because “turn end” aligns with actual detected activity (as determined by VAD), not incidental pauses/noise dips.

## Future barge-in correctness (legitimate interruption vs noise)
The barge-in pipeline should avoid treating VAD start as an unconditional interruption.
It should confirm whether the interruption candidate is (a) legitimate user speech and (b) truly an interruption.

Use a 2-stage “candidate → confirm” pipeline instead of treating VAD start as an interruption immediately.

Stage A (fast): server-side VAD (RMS + adaptive noise floor) + NR analysis to flag a candidate interruption window.
Stage B (slow but reliable): confirm using short ASR (or ASR confidence) or a lightweight “is this actual speech?” classifier before canceling/carrying over the agent response.
Require sustained speech, not just a threshold-crossing.

For interruptions specifically, raise the “debounce” and require multiple consecutive frames above threshold (or a minimum speech duration like 250–600ms) before declaring “legitimate interruption.”
This reduces “one-frame noise spike” interruptions.
Gate by ASR confidence / meaningful text.

If the candidate audio window produces empty/garbage transcription, very low confidence, or only filler tokens, treat it as noise and do not interrupt the agent.
If transcription is meaningful (even a short keyword like “wait” / “no” / question intent), then allow interruption.

Use an “interrupt hypothesis timeout” and rollbacks.

Don’t instantly commit to an interruption; instead, wait a short grace period (e.g., collect 0.4–1.0s more) to see if the speech continues.
If subsequent frames degrade back to noise, keep the agent speaking where it left off.
Use a stricter VAD profile during agent speech than during user speech.

When the agent is talking, set VAD thresholds more conservatively (higher start threshold / higher noise multiplier) so background pickup doesn’t look like user speech.
Then switch to less conservative thresholds once a user-confirmation signal arrives (ASR confidence or sustained speech).
Keep “where to continue” deterministic.

If interruption is rejected as noise, the system should not cancel the agent output stream (or should resume from the last stable point).
If interruption is accepted, then cancel and start a new user turn normally.

Trade-off preference
- “Max immediacy” increases false interrupts but allows faster responses if rollbacks are robust.
- “High correctness” uses stricter confirmation and grace periods for fewer wrong interruptions but slightly slower barge-in.

## Future user-voice vs background/other-people differentiation (while agent is speaking)
While the agent is speaking, the system should differentiate user voice from background speech or other people.

Best option: speaker verification
- Record an enrollment sample for the user (e.g. first clean utterance) and compute a speaker embedding.
- Verify interruption candidates by comparing embeddings.
- Only accept barge-in when speaker match score is above threshold.

Good option: diarization
- If diarization is available, attribute speech segments to speakers.
- Accept interruption only when the segment belongs to the enrolled/primary speaker (or the dominant expected speaker).

Fallback options: interaction consistency signals
- If ASR output is in the expected language/profile, or matches expected intent (“actually…” / “my name is…”), treat it as likely user speech.
- If ASR is random fragments, different language, or extremely inconsistent, treat it as background.
- Improve echo suppression and noise suppression in the client audio capture path (echo/far-field artifacts look like activity and reduce barge-in accuracy).

Reliability guardrail: optional barge-in phrase
- In very noisy environments, require a short intent phrase or keyword (e.g. “stop”, “hold on”, “pause”, “question: …”) before allowing interruption.

## Can enrollment be based on “first user input” (and expected verification CPU cost)?
Yes, it is possible to use the first “confirmed user speech” segment as enrollment and compute a speaker embedding.
However, doing it from only one sample can be brittle because the first utterance is often the noisiest (far-field mic, background people, room echo).

Practical recommendation for enrollment stability
- Enroll only after you have a high-confidence user segment:
  - VAD says it is speech for long enough (e.g. >0.8–1.0s).
  - ASR transcription is non-empty and reasonably confident (or at least “meaningful”).
- Use the first N segments (typically 2–3) and average embeddings or use a running average.
- Optionally refresh enrollment when a “very clean” confirmed segment occurs later (adapts to mic distance/position changes).

CPU cost per turn (typical ballparks)
The dominant cost is speaker embedding extraction; similarity comparison is usually negligible.

If verification runs only when VAD flags a likely interruption candidate (recommended):
- Average cost per turn is often small because most turns do not trigger verification.
- A rough mental model: if interruption candidates occur ~0.1 times per turn and each candidate takes ~100ms CPU, average is ~10ms CPU per turn.

If verification runs on every user segment or continuously:
- You may pay embedding extraction frequently.
- Typical ballparks per candidate: ~40–150ms for a small/optimized embedding model per ~1s of 16kHz audio (up to ~150–500ms for heavier models / slower runtimes).
- Similarity computation: microseconds to a couple ms (negligible compared to embedding).

To tighten the estimate for your exact plan, measure with your chosen embedding model, runtime (server vs on-device), and verified audio duration (e.g. 0.5s / 1s / 2s).

## Scope
- Askable WS server voice proxy logic:
  - `apps/askable/src/lib/websocket/voice-proxy.js`
  - `apps/askable/src/lib/websocket/server-vad.js`
- Widget UI transition remains driven by existing `silence_detected` handling:
  - `apps/askable/src/widget/askable-ws.tsx`

## Acceptance Criteria
- With server VAD enabled, `silence_detected` (and any corresponding `audioStreamEnd`) should not trigger while the user is actively speaking (including short intra-utterance pauses).
- In noisy backgrounds, user speech segmentation should be more stable (fewer mid-utterance cutoffs; fewer fragmented transcriptions).
- Agent response timing/disconnect behavior remains consistent with the previous “after silence timeout” safety logic.

## Observability / Debugging
When running with debug logs enabled, engineers should be able to correlate:
- VAD segment markers: `activityStart`, `activityEnd`, `audioStreamEnd`
- proxy UI marker: `silence_detected`
- disconnect timer starts: “no agent response after silence”

