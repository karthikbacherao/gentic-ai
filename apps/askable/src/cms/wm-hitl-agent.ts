/**
 * CMS content for Workflow Manager HITL steps using **`askable.hitl`**.
 */

export const wmHitlAgentCms = {
  agentId: 'askable.hitl',
  defaultStepConfigExample: {
    hitl: {
      reviewers: ['reviewer@example.com'],
      emailSubject: '[Approval required] Release deploy',
      requestTitle: 'Approve production deploy',
      summary: 'Summarize what the reviewer is approving.',
    },
  },
  compilerHint:
    'For human sign-off, use kind human_approval with agentId askable.hitl and stepConfig.hitl.reviewers (email list).',
} as const;
