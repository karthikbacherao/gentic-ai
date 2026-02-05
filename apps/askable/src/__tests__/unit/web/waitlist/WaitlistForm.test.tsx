import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderWithProviders, screen, fireEvent, waitFor } from '@/test-utils/render';
import { WaitlistForm } from '@/components/WaitlistForm';

describe('WaitlistForm', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    global.fetch = originalFetch as typeof fetch;
  });

  it('submits a valid email and clears errors (UT-WAIT-001)', async () => {
    const onSuccess = vi.fn();

    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ message: 'Successfully joined the waitlist!' }),
    } as any);

    renderForm({ onSuccess });

    const input = screen.getByPlaceholderText(/enter your email/i);
    const button = screen.getByRole('button', { name: /join/i });

    // Enter valid email and submit
    fireEvent.change(input, { target: { value: 'user@example.com' } });
    fireEvent.click(button);

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/waitlist',
        expect.objectContaining({
          method: 'POST',
        }),
      );
      expect(onSuccess).toHaveBeenCalledWith('Successfully joined the waitlist!');
      expect(screen.getByText(/successfully joined the waitlist/i)).toBeInTheDocument();
    });
  });

  it('keeps submit disabled when email is empty (UT-WAIT-002)', async () => {
    const onError = vi.fn();

    global.fetch = vi.fn(); // should not be called when email is empty

    renderForm({ onError });

    const input = screen.getByPlaceholderText(/enter your email/i);
    const button = screen.getByRole('button', { name: /join/i });

    // Start with empty email (default state)
    expect((input as HTMLInputElement).value).toBe('');
    expect(button).toBeDisabled();

    // Ensure no network call is made
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('shows generic error message on network failure (UT-WAIT-003)', async () => {
    const onError = vi.fn();

    global.fetch = vi.fn().mockRejectedValue(new Error('Network error'));

    renderForm({ onError });

    const input = screen.getByPlaceholderText(/enter your email/i);
    const button = screen.getByRole('button', { name: /join/i });

    fireEvent.change(input, { target: { value: 'user@example.com' } });
    fireEvent.click(button);

    await waitFor(() => {
      expect(onError).toHaveBeenCalled();
      expect(
        screen.getByText(/network error\. please check your connection and try again\./i),
      ).toBeInTheDocument();
    });
  });
});

function renderForm(props?: React.ComponentProps<typeof WaitlistForm>) {
  return renderWithProviders(<WaitlistForm {...props} />);
}

