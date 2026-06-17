import { describe, expect, it } from 'vitest';

import {
  buildAskableDemoCtaLine,
  escapeHtml,
  ensureEmailCtaLine,
  formatEmailContent,
  htmlToPlainTextEmail,
  looksLikeHtml,
  normalizeDraftEmailBody,
  plainTextToHtmlBody,
} from '@/lib/email/resend';

describe('resend email formatting', () => {
  it('preserves plain-text line breaks using paragraph and br tags', () => {
    const body = 'Hello,\n\nThis is paragraph two.\n\nBest regards,\nKarthik';
    const html = plainTextToHtmlBody(body);

    expect(html).toContain('<p style=');
    expect(html).toContain('<br>');
    expect(html).toContain('Hello,');
    expect(html).toContain('This is paragraph two.');
    expect(html).toContain('Best regards,<br>');
    expect(html).not.toContain('white-space: pre-wrap');
  });

  it('linkifies URLs in HTML output', () => {
    const html = plainTextToHtmlBody(
      'See a demo of Askable - https://askable.gentic.in'
    );

    expect(html).toContain(
      '<a href="https://askable.gentic.in" style="'
    );
    expect(html).toContain('https://askable.gentic.in</a>');
  });

  it('builds canonical demo CTA line', () => {
    expect(buildAskableDemoCtaLine()).toBe(
      'See a demo of Askable - https://askable.gentic.in'
    );
  });

  it('ensureEmailCtaLine repairs orphaned schedule-demo text and injects URL', () => {
    const cta = buildAskableDemoCtaLine();
    const repaired = ensureEmailCtaLine(
      'Hi Karthik,\n\nGreat product.\n\nSchedule a Demo Here\n\nBest regards,\nAskable Sales Team',
      cta,
      'https://askable.gentic.in'
    );

    expect(repaired).toContain(cta);
    expect(repaired).not.toMatch(/schedule a demo here/i);
    expect(repaired).toContain('Best regards,');
  });

  it('escapes HTML in plain-text bodies', () => {
    const html = plainTextToHtmlBody('Use <script> & "quotes"');
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('&amp;');
    expect(html).toContain('&quot;quotes&quot;');
  });

  it('converts HTML drafts to plain text with breaks preserved', () => {
    const html = `<p>Hi Karthik,</p><p>Paragraph two.</p><p><a href="https://askable.gentic.in">Schedule a Demo Here</a></p><p>Best regards,<br>Askable Sales Team<br>Sales<br>Askable<br>https://askable.gentic.in</p>`;
    const plain = htmlToPlainTextEmail(html);

    expect(plain).toContain('Hi Karthik,');
    expect(plain).toContain('Paragraph two.');
    expect(plain).toContain('Schedule a Demo Here (https://askable.gentic.in)');
    expect(plain).toContain('Best regards,');
    expect(plain).toContain('Askable Sales Team');
    expect(plain).not.toContain('<p>');
  });

  it('formatEmailContent keeps normalized plain text for text part', () => {
    const formatted = formatEmailContent('Line one\nLine two');
    expect(formatted.text).toBe('Line one\nLine two');
    expect(formatted.html).toContain('<!DOCTYPE html>');
    expect(formatted.html).toContain('Line one<br>');
  });

  it('normalizeDraftEmailBody handles html and plain text', () => {
    expect(normalizeDraftEmailBody('Hello\n\nWorld')).toBe('Hello\n\nWorld');
    expect(
      normalizeDraftEmailBody('<p>Hello</p><p>World</p>')
    ).toBe('Hello\n\nWorld');
  });

  it('detects existing HTML bodies', () => {
    expect(looksLikeHtml('<p>Hello</p>')).toBe(true);
    expect(looksLikeHtml('Hello\nWorld')).toBe(false);
  });

  it('escapeHtml handles special characters', () => {
    expect(escapeHtml(`a & b < c > d "e" 'f'`)).toBe(
      `a &amp; b &lt; c &gt; d &quot;e&quot; &#39;f&#39;`
    );
  });
});
