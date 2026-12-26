import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/preact';
import { LocationProvider } from 'preact-iso';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setLocale } from '../../lib/i18n';
import { instance } from '../../lib/session';
import { SignInPage } from './SignInPage';

const fetchMock = vi.fn<typeof fetch>();

function respond(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

beforeEach(() => {
  setLocale('en');
  vi.stubGlobal('fetch', fetchMock);
  instance.value = {
    needs_setup: false,
    signup_mode: 'invite',
    ai_enabled: false,
    email_enabled: true,
    social_providers: ['github', 'google'],
    edition: 'self-hosted',
    version: 'test',
  };
  render(
    <LocationProvider>
      <SignInPage />
    </LocationProvider>,
  );
});

afterEach(() => {
  cleanup();
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

describe('social sign-in', () => {
  it.each(['GitHub', 'Google'])('shows a network failure of the %s button', async (provider) => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    fireEvent.click(screen.getByRole('button', { name: new RegExp(provider) }));
    expect(await screen.findByText('Something went wrong.')).toBeTruthy();
  });

  it('shows the rate limit and clears it on the next attempt', async () => {
    fetchMock.mockResolvedValueOnce(
      respond(429, { code: 'rate_limited', detail: 'Too many requests — slow down' }),
    );
    fetchMock.mockReturnValueOnce(new Promise(() => {}));
    const button = screen.getByRole('button', { name: /GitHub/ });
    fireEvent.click(button);
    expect(await screen.findByText('Too many requests — slow down')).toBeTruthy();

    fireEvent.click(button);
    await waitFor(() => expect(screen.queryByText(/Too many requests/)).toBeNull());
  });
});
