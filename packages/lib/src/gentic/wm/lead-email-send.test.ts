import { describe, expect, it } from 'vitest';
import {
  buildLeadEmailSendStepConfig,
  parseEmailDraftFromAgentOutput,
  pickLeadRecipientEmail,
} from './lead-email-send';

describe('parseEmailDraftFromAgentOutput', () => {
  it('splits Subject line and body', () => {
    const r = parseEmailDraftFromAgentOutput(
      'Subject: Hello there\n\nHi Karthik,\n\nThanks.',
    );
    expect(r.subject).toBe('Hello there');
    expect(r.body).toContain('Hi Karthik');
  });

  it('normalizes signature to Askable Sales Team', () => {
    const r = parseEmailDraftFromAgentOutput(
      'Subject: Intro\n\nHi,\n\nBody.\n\nBest regards,\n\n[Your Name]\nAskable Team',
    );
    expect(r.body).not.toContain('[Your Name]');
    expect(r.body).toMatch(/Askable Sales Team\s*$/);
  });
});

describe('pickLeadRecipientEmail', () => {
  it('reads email from extract JSON', () => {
    expect(
      pickLeadRecipientEmail(
        '```json\n{"email":"lead@example.com","phone":"+1"}\n```',
        undefined,
      ),
    ).toBe('lead@example.com');
  });

  it('reads email from instance input', () => {
    expect(pickLeadRecipientEmail(undefined, { email: 'x@y.com' })).toBe('x@y.com');
  });
});

describe('buildLeadEmailSendStepConfig', () => {
  it('builds sendEmail block', () => {
    const cfg = buildLeadEmailSendStepConfig({
      to: 'lead@example.com',
      draftText: 'Subject: Intro\n\nBody here',
    });
    expect(cfg?.sendEmail.to).toBe('lead@example.com');
    expect(cfg?.sendEmail.subject).toBe('Intro');
    expect(cfg?.sendEmail.body).toContain('Body here');
  });
});
