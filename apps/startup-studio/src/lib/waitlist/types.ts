/** Waitlist application payload collected across the two-step hero flow. */
export type WaitlistFormData = {
  email: string;
  /** Maps to API/DB `background`. */
  founderPersona: string | null;
  /** Maps to API/DB `stage`. */
  stage: string | null;
  /** Maps to API/DB `bottleneck`. */
  mainBottleneck: string | null;
  /** Optional free-text (e.g. incubator name or Other detail). */
  bottleneckOther: string;
};

export type WaitlistFlowStep = 'capture' | 'qualify' | 'confirm';

export const emptyWaitlistFormData = (): WaitlistFormData => ({
  email: '',
  founderPersona: null,
  stage: null,
  mainBottleneck: null,
  bottleneckOther: '',
});
