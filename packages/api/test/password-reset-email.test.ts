import { env } from 'cloudflare:test';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { BASE, call, json, OWNER_EMAIL, setupOwner } from './helpers';

const bindings = env as unknown as { RESEND_API_KEY: string; EMAIL_FROM?: string };
const UNDELIVERED = 'password reset email could not be delivered';

const requestReset = (email: string) =>
  call('/api/auth/request-password-reset', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: BASE },
    body: JSON.stringify({ email, redirectTo: `${BASE}/reset-password` }),
  });

beforeAll(async () => {
  await setupOwner();
});

describe('requesting a password reset by email', () => {
  const provider = vi.fn<typeof fetch>();
  let log: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    bindings.RESEND_API_KEY = 'test-key';
    bindings.EMAIL_FROM = 'croquis@example.com';
    vi.stubGlobal('fetch', provider);
    log = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    bindings.RESEND_API_KEY = '';
    bindings.EMAIL_FROM = undefined;
    provider.mockReset();
    vi.unstubAllGlobals();
    log.mockRestore();
  });

  it.each([
    ['rejects the mail', async () => new Response('{}', { status: 500 })],
    [
      'is unreachable',
      async () => {
        throw new TypeError('network');
      },
    ],
  ])('answers alike for known and unknown addresses when the provider %s', async (_, reply) => {
    provider.mockImplementation(reply);
    const known = await requestReset(OWNER_EMAIL);
    await vi.waitFor(() => expect(log).toHaveBeenCalledWith(UNDELIVERED));
    const unknown = await requestReset('nobody@example.com');

    expect(provider).toHaveBeenCalledTimes(1);
    expect(known.status).toBe(200);
    expect(unknown.status).toBe(known.status);
    expect(await json(unknown)).toEqual(await json(known));
    // The operator's log names neither the address nor the link.
    expect(JSON.stringify(log.mock.calls)).not.toMatch(/owner@example\.com|reset-password\//);
  });

  it('does not wait for the provider, so timing does not reveal the account', async () => {
    let finish: (response: Response) => void = () => {};
    provider.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    expect((await requestReset(OWNER_EMAIL)).status).toBe(200);
    expect(provider).toHaveBeenCalledTimes(1);
    finish(new Response('{}'));
  });
});

it('refuses every reset request alike when the instance cannot send email', async () => {
  for (const email of [OWNER_EMAIL, 'nobody@example.com']) {
    const response = await requestReset(email);
    expect(response.status).toBe(501);
    expect((await json(response)).code).toBe('email_disabled');
  }
});
