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

  it.each([
    ['Croquis', { code: 'rate_limited', detail: 'Too many requests' }],
    ['Better Auth', { message: 'Too many requests. Please try again later.' }],
  ])('translates the rate limit of %s and clears it on the next attempt', async (_, body) => {
    setLocale('ja');
    fetchMock.mockResolvedValueOnce(respond(429, body));
    fetchMock.mockReturnValueOnce(new Promise(() => {}));
    const button = screen.getByRole('button', { name: /GitHub/ });
    fireEvent.click(button);
    expect(await screen.findByText(/試行回数が多すぎます/)).toBeTruthy();

    fireEvent.click(button);
    await waitFor(() => expect(screen.queryByText(/試行回数が多すぎます/)).toBeNull());
  });
});
