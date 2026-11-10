import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SectionFlow } from '@/components/dashboard/SectionFlow';
import { dashboardIds } from '@/cms/dashboard';
import { founderFitIds } from '@/cms/founder-fit';
import { renderWithProviders, screen, waitFor } from '@/test-utils/render';

const completeDraft = {
  links: { linkedinUrl: 'https://linkedin.com/in/demo', githubUrl: '', portfolioUrl: '', twitterUrl: '' },
  uploadId: null,
  resumeFilename: null,
  mirror: {
    domainTenure: '8 years B2B SaaS',
    techStack: 'Next.js',
    distribution: 'Warm network',
    verifiedByFounder: true,
  },
  baselines: {
    functionalSuperpower: 'full_stack_ai',
    warmNetworkBand: '3_10',
    runwayMonths: 12,
    commitmentLevel: 'full_time',
    validationBudget: '500_2500',
    executionHistory: 'Shipped two tools.',
  },
  governance: {
    ventureArchetype: 'bootstrapped_cashflow',
    richVsKing: 'king',
    dilutionOpenness: 'zero',
  },
  agentMode: {
    selectedSuperpowers: ['gatekeeper'],
    pushbackIntensity: 'high',
  },
};

describe('SectionFlow', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.includes('/api/founder-fit/state')) {
          return Response.json({
            founderFit: { currentStep: 'profile', currentScreen: 'explainer' },
            stage1: { draft: completeDraft, locked: false },
          });
        }
        if (url.includes('/api/founder-fit/steps/profile') && init?.method === 'PUT') {
          return Response.json({ draft: completeDraft });
        }
        if (url.includes('/api/founder-fit/steps/profile') && init?.method === 'POST') {
          return Response.json({ locked: true });
        }
        return Response.json({ error: 'unexpected' }, { status: 500 });
      }),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders 4-step stepper and moves explainer → form → diagnosis via labeled buttons', async () => {
    const user = userEvent.setup();
    renderWithProviders(<SectionFlow />);

    await waitFor(() => {
      expect(document.getElementById(dashboardIds.stepper.root)).toBeTruthy();
      expect(document.getElementById(founderFitIds.section('profile').explainer)).toBeTruthy();
    });

    expect(document.getElementById(dashboardIds.stepper.step('profile'))).toBeTruthy();
    expect(document.getElementById(dashboardIds.stepper.step('mindset'))).toBeTruthy();
    expect(document.getElementById(dashboardIds.stepper.step('capability'))).toBeTruthy();
    expect(document.getElementById(dashboardIds.stepper.step('fmf'))).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(document.getElementById(founderFitIds.section('profile').form)).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'Continue to diagnosis' }));
    await waitFor(() => {
      expect(document.getElementById(founderFitIds.section('profile').diagnosis)).toBeTruthy();
    });
  });
});

