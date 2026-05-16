import { describe, expect, it } from 'vitest';
import { buildHitlApprovalEmailHtml, buildHitlResolveUrls } from './hitl-email';

describe('buildHitlResolveUrls', () => {
  it('builds approve and deny URLs', () => {
    const urls = buildHitlResolveUrls({
      publicBaseUrl: 'https://app.example.com',
      tenantId: 'ten',
      instanceId: 'inst',
      stepId: 'step_hitl',
      resumeToken: 'tok123',
    });
    expect(urls.approveUrl).toContain('approved=true');
    expect(urls.denyUrl).toContain('approved=false');
    expect(urls.approveUrl).toContain('resumeToken=tok123');
  });
});

describe('buildHitlApprovalEmailHtml', () => {
  it('includes approve and deny buttons', () => {
    const html = buildHitlApprovalEmailHtml(
      {
        approveUrl: 'https://app.example.com/api/wm/hitl/resolve?approved=true',
        denyUrl: 'https://app.example.com/api/wm/hitl/resolve?approved=false',
      },
      {
        requestTitle: 'Test approval',
        instanceId: 'i1',
        stepId: 's1',
      },
    );
    expect(html).toContain('Approve');
    expect(html).toContain('Deny');
    expect(html).toContain('approved=true');
  });

  it('includes draft body when approvalDraft is set', () => {
    const html = buildHitlApprovalEmailHtml(
      {
        approveUrl: 'https://app.example.com/a',
        denyUrl: 'https://app.example.com/d',
      },
      {
        requestTitle: 'Review email',
        approvalDraft: 'Subject: Hi\n\nPlease approve this copy.',
        instanceId: 'i1',
        stepId: 's1',
      },
    );
    expect(html).toContain('Draft to approve');
    expect(html).toContain('Subject: Hi');
  });
});
