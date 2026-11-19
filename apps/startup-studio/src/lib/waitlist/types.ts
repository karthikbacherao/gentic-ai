import type { bottleneckOptions, backgroundOptions, stageOptions } from './schemas';

export type FounderPersona = (typeof backgroundOptions)[number];
export type FounderStage = (typeof stageOptions)[number];
export type MainBottleneck = (typeof bottleneckOptions)[number];

/** Waitlist application payload collected across the two-step hero flow. */
export type WaitlistFormData = {
  email: string;
  founderPersona: FounderPersona | null;
  stage: FounderStage | null;
  mainBottleneck: MainBottleneck | null;
  /** Required when mainBottleneck is Other. */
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
