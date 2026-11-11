import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LaunchOsLoginPage } from '@/components/dashboard/LaunchOsLoginPage';
import { dashboardIds, dashboardLoginPage } from '@/cms/dashboard';
import { resolveAppTenantId } from '@/lib/constants';
import { renderWithProviders, screen, waitFor } from '@/test-utils/render';

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(''),
}));

describe('LaunchOsLoginPage', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json({ ok: true })),
    );
    // @ts-expect-error test stub
    delete window.location;
    // @ts-expect-error test stub
    window.location = { assign: vi.fn() };
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders email/password with static labels and submits login', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LaunchOsLoginPage />);

    expect(document.getElementById(dashboardIds.login.form)).toBeTruthy();
    expect(document.getElementById(dashboardIds.login.tenant)).toBeNull();
    const email = screen.getByLabelText(new RegExp(dashboardLoginPage.emailLabel, 'i'));
    const password = screen.getByLabelText(new RegExp(dashboardLoginPage.passwordLabel, 'i'));
    expect(email).toBeTruthy();
    expect(password).toBeTruthy();

    const submit = await screen.findByRole('button', { name: dashboardLoginPage.submitLabel });
    await waitFor(() => expect(submit).not.toBeDisabled());

    await user.clear(password);
    await user.type(password, 'demo-password');
    await user.click(submit);

    await waitFor(() => {
      expect(fetch).toHaveBeenCalled();
    });
    const call = vi.mocked(fetch).mock.calls[0];
    expect(String(call?.[0])).toContain('/api/auth/login');
    const body = JSON.parse(String(call?.[1]?.body || '{}')) as {
      tenantId?: string;
      email?: string;
      password?: string;
    };
    expect(body.tenantId).toBe(resolveAppTenantId());
    expect(body.password).toBe('demo-password');
  });
});
