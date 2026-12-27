import { cleanup, fireEvent, render, screen } from '@testing-library/preact';
import { LocationProvider } from 'preact-iso';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setLocale } from '../../lib/i18n';
import { instance } from '../../lib/session';
import { ForgotPasswordPage, ResetPasswordPage } from './PasswordPages';

function respond(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  setLocale('en');
  vi.stubGlobal('fetch', fetchMock);
  instance.value = {
    needs_setup: false,
    signup_mode: 'invite',
    ai_enabled: false,
    email_enabled: true,
    social_providers: [],
    edition: 'self-hosted',
    version: 'test',
  };
});

afterEach(() => {
  cleanup();
  fetchMock.mockReset();
  vi.unstubAllGlobals();
  history.replaceState(null, '', '/');
});

describe('ForgotPasswordPage', () => {
  it('only confirms the request when it succeeded, and can be retried', async () => {
    fetchMock.mockResolvedValueOnce(respond(503, { code: 'email_unavailable' }));
    fetchMock.mockResolvedValueOnce(respond(200, { status: true }));
    render(
      <LocationProvider>
        <ForgotPasswordPage />
      </LocationProvider>,
    );
    fireEvent.input(screen.getByLabelText('Email'), { target: { value: 'a@example.com' } });
    const form = screen.getByLabelText('Email').closest('form') as HTMLFormElement;
    fireEvent.submit(form);
    expect(await screen.findByText(/can’t send reset links right now/)).toBeTruthy();
    expect(screen.queryByText(/Request received/)).toBeNull();

    fireEvent.submit(form);
    // Never claims a mail went out: the server does not reveal that.
    const notice = await screen.findByText(/Request received/);
    expect(notice.textContent).toMatch(
      /can’t say whether .* registered or whether an email went out/,
    );
    expect(notice.textContent).toMatch(/If no reset link arrives .*ask your instance operator/);
    expect(document.body.textContent).not.toMatch(/we’ll (send|email)/);
    expect(screen.queryByText(/can’t send reset links right now/)).toBeNull();
  });

  it('does not call a rate limit a mail outage', async () => {
    fetchMock.mockResolvedValueOnce(respond(429, { code: 'rate_limited' }));
    render(
      <LocationProvider>
        <ForgotPasswordPage />
      </LocationProvider>,
    );
    fireEvent.submit(screen.getByLabelText('Email').closest('form') as HTMLFormElement);
    expect(await screen.findByText(/Too many attempts/)).toBeTruthy();
    expect(screen.queryByText(/can’t send reset links right now/)).toBeNull();
  });
});

describe('ResetPasswordPage', () => {
  function submitWith(password: string, response: Response) {
    history.replaceState(null, '', '/reset-password?token=t0ken');
    fetchMock.mockResolvedValueOnce(response);
    render(
      <LocationProvider>
        <ResetPasswordPage />
      </LocationProvider>,
    );
    const input = screen.getByLabelText(/New password/);
    fireEvent.input(input, { target: { value: password } });
    fireEvent.submit(input.closest('form') as HTMLFormElement);
  }

  it('says the link is invalid only when the token is rejected', async () => {
    submitWith('a new password', respond(400, { code: 'INVALID_TOKEN', message: 'Invalid token' }));
    expect(await screen.findByText(/invalid or has expired/)).toBeTruthy();
    expect(screen.queryByLabelText(/New password/)).toBeNull();
  });

  it('shows the reason and keeps the form for other failures', async () => {
    submitWith(
      'x'.repeat(201),
      respond(400, { code: 'PASSWORD_TOO_LONG', message: 'Password too long' }),
    );
    expect(await screen.findByText('Password too long')).toBeTruthy();
    expect(screen.queryByText(/invalid or has expired/)).toBeNull();
    expect(screen.getByLabelText(/New password/)).toBeTruthy();
  });
});
