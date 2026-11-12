import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LaunchOsLoginPage } from '@/components/dashboard/LaunchOsLoginPage';
import { dashboardIds, dashboardLoginPage } from '@/cms/dashboard';
import { resolveAppTenantId } from '@/lib/constants';
import { renderWithProviders, screen, waitFor } from '@/test-utils/render';

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(''),
}));

function inputById(id: string): HTMLInputElement {
  const el = document.getElementById(id);
  if (!(el instanceof HTMLInputElement)) {
    throw new Error(`Missing input #${id}`);
  }
  return el;
}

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

  it('renders email/password without demo credentials and submits login', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LaunchOsLoginPage />);

    expect(document.getElementById(dashboardIds.login.form)).toBeTruthy();
    expect(document.getElementById(dashboardIds.login.tenant)).toBeNull();
    expect(screen.queryByText(/demo@gentic\.in/i)).toBeNull();
    expect(screen.queryByText(/demo-password/i)).toBeNull();

    const email = inputById(dashboardIds.login.email);
    const password = inputById(dashboardIds.login.password);
    expect(email.value).toBe('');

    const submit = document.getElementById(dashboardIds.login.submit) as HTMLButtonElement;
    expect(submit).toBeTruthy();
    expect(submit).not.toBeDisabled();

    await user.type(email, 'founder@example.com');
    await user.type(password, 'secure-password');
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
    expect(body.email).toBe('founder@example.com');
    expect(body.password).toBe('secure-password');
  });

  it('switches to signup and posts to /api/auth/signup', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LaunchOsLoginPage />);

    await user.click(document.getElementById(dashboardIds.login.modeSignUp)!);
    expect(screen.getByText(dashboardLoginPage.titleSignUp)).toBeTruthy();
    expect(document.getElementById(dashboardIds.login.confirmPassword)).toBeTruthy();

    const email = inputById(dashboardIds.login.email);
    const password = inputById(dashboardIds.login.password);
    const confirm = inputById(dashboardIds.login.confirmPassword);

    const submit = document.getElementById(dashboardIds.login.submit) as HTMLButtonElement;
    expect(submit).toBeTruthy();
    expect(submit.textContent).toContain(dashboardLoginPage.submitSignUpLabel);
    expect(submit).not.toBeDisabled();

    await user.type(email, 'new@example.com');
    await user.type(password, 'secure-password');
    await user.type(confirm, 'secure-password');
    await user.click(submit);

    await waitFor(() => {
      expect(fetch).toHaveBeenCalled();
    });
    const call = vi.mocked(fetch).mock.calls[0];
    expect(String(call?.[0])).toContain('/api/auth/signup');
    const body = JSON.parse(String(call?.[1]?.body || '{}')) as {
      email?: string;
      password?: string;
    };
    expect(body.email).toBe('new@example.com');
    expect(body.password).toBe('secure-password');
  });
});
