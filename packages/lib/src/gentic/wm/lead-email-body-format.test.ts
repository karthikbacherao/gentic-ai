import { describe, expect, it } from 'vitest';
import { leadEmailBodyToHtml, normalizeLeadEmailPlainBody } from './lead-email-body-format';

describe('normalizeLeadEmailPlainBody', () => {
  it('replaces placeholder signature with Askable Sales Team', () => {
    const body = normalizeLeadEmailPlainBody(
      'Hi Karthik,\n\nIntro text.\n\nBest regards,\n\n[Your Name]\nAskable Team',
    );
    expect(body).not.toContain('[Your Name]');
    expect(body).toMatch(/Askable Sales Team\s*$/);
    expect(body).not.toMatch(/\nAskable Team\s*$/);
  });

  it('trims trailing spaces on lines', () => {
    const body = normalizeLeadEmailPlainBody('Line one   \n\nLine two  ');
    expect(body).toBe('Line one\n\nLine two\n\nBest regards,\n\nAskable Sales Team');
  });
});

describe('leadEmailBodyToHtml', () => {
  it('uses paragraph tags instead of pre-wrap double breaks', () => {
    const html = leadEmailBodyToHtml('Para one.\n\nPara two.');
    expect(html).toContain('<p ');
    expect(html).not.toContain('pre-wrap');
    expect(html).toContain('Para one.');
    expect(html).toContain('Para two.');
  });
});
