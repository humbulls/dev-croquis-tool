import { env } from 'cloudflare:test';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { BASE, call, json, OWNER_EMAIL, setupOwner } from './helpers';

const bindings = env as unknown as { RESEND_API_KEY: string; EMAIL_FROM?: string };
const UNDELIVERED = 'password reset email could not be delivered';

const post = (path: string, body: unknown) =>
  call(`/api/auth/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: BASE },
    body: JSON.stringify(body),
  });

const requestReset = (email: string) =>
  post('request-password-reset', { email, redirectTo: `${BASE}/reset-password` });

beforeAll(async () => {
  await setupOwner();
});

describe('requesting a password reset by email', () => {
  /** Resend: `domains` answers the availability check, `emails` takes the mail. */
  const domains = vi.fn<() => Promise<Response>>();
  const emails = vi.fn<(init: RequestInit) => Promise<Response>>();
  let log: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    bindings.RESEND_API_KEY = 'test-key';
    bindings.EMAIL_FROM = 'croquis@example.com';
    vi.stubGlobal('fetch', (url: string, init: RequestInit) =>
      url.endsWith('/domains') ? domains() : emails(init),
    );
    domains.mockImplementation(async () => Response.json({ data: [] }));
    log = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    bindings.RESEND_API_KEY = '';
    bindings.EMAIL_FROM = undefined;
    domains.mockReset();
    emails.mockReset();
    vi.unstubAllGlobals();
    log.mockRestore();
  });

  it.each([
    ['is down', async () => new Response('oops', { status: 500 })],
    ['is unreachable', () => Promise.reject(new TypeError('network'))],
    [
      'rejects the API key',
      async () => Response.json({ name: 'validation_error' }, { status: 401 }),
    ],
  ])('reports the failure to everyone alike when the provider %s', async (_, reply) => {
    domains.mockImplementation(reply);
    for (const email of [OWNER_EMAIL, 'nobody@example.com']) {
      const response = await requestReset(email);
      expect(response.status).toBe(503);
      expect((await json(response)).code).toBe('email_unavailable');
    }
    expect(emails).not.toHaveBeenCalled();
  });

  it('works with a send-only API key', async () => {
    domains.mockImplementation(async () =>
      Response.json({ name: 'restricted_api_key' }, { status: 401 }),
    );
    emails.mockImplementation(async () => Response.json({ id: '1' }));
    expect((await requestReset(OWNER_EMAIL)).status).toBe(200);
    expect(emails).toHaveBeenCalledTimes(1);
  });

  it('sends a working link when the caller names no page to return to', async () => {
    emails.mockImplementation(async () => Response.json({ id: '1' }));
    expect((await post('request-password-reset', { email: OWNER_EMAIL })).status).toBe(200);
    const mail = JSON.parse(String(emails.mock.calls[0]?.[0].body)) as { text: string };
    const link = new URL(/^http\S+$/m.exec(mail.text)?.[0] ?? '');

    const opened = await call(`${link.pathname}${link.search}`, { redirect: 'manual' });
    const page = new URL(opened.headers.get('location') ?? '');
    expect(`${page.origin}${page.pathname}`).toBe(`${BASE}/reset-password`);

    const newPassword = 'a brand new password';
    const token = page.searchParams.get('token');
    expect((await post('reset-password', { token, newPassword })).status).toBe(200);
    const signIn = await post('sign-in/email', { email: OWNER_EMAIL, password: newPassword });
    expect(signIn.status).toBe(200);
  });

  it.each([
    ['is refused', async () => new Response('{}', { status: 422 })],
    ['hits an outage', async () => new Response('oops', { status: 500 })],
    ['cannot be handed over', () => Promise.reject(new TypeError('network'))],
  ])('does not reveal the account when only the mail itself %s', async (_, reply) => {
    emails.mockImplementation(reply);
    const known = await requestReset(OWNER_EMAIL);
    await vi.waitFor(() => expect(log).toHaveBeenCalledWith(UNDELIVERED));
    const unknown = await requestReset('nobody@example.com');

    expect(emails).toHaveBeenCalledTimes(1);
    expect(known.status).toBe(200);
    expect(unknown.status).toBe(known.status);
    expect(await json(unknown)).toEqual(await json(known));
    // The operator's log names neither the address nor the link.
    expect(JSON.stringify(log.mock.calls)).not.toMatch(/owner@example\.com|reset-password\//);
  });

  it('does not reveal the account when the reset token cannot be stored', async () => {
    await env.DB.exec(
      "CREATE TRIGGER reset_fails BEFORE INSERT ON verifications BEGIN SELECT RAISE(ABORT, 'full'); END",
    );
    try {
      const known = await requestReset(OWNER_EMAIL);
      const unknown = await requestReset('nobody@example.com');
      expect(emails).not.toHaveBeenCalled();
      expect(log).toHaveBeenCalledWith('password reset request failed', expect.any(String));
      expect(known.status).toBe(200);
      expect(unknown.status).toBe(known.status);
      expect(await json(unknown)).toEqual(await json(known));
    } finally {
      await env.DB.exec('DROP TRIGGER reset_fails');
    }
  });

  it('does not wait for the provider, so timing does not reveal the account', async () => {
    let finish: (response: Response) => void = () => {};
    emails.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    expect((await requestReset(OWNER_EMAIL)).status).toBe(200);
    expect(emails).toHaveBeenCalledTimes(1);
    finish(new Response('{}'));
  });
});

it('refuses every reset request alike when the instance cannot send email', async () => {
  for (const email of [OWNER_EMAIL, 'nobody@example.com']) {
    const response = await requestReset(email);
    expect(response.status).toBe(503);
    expect((await json(response)).code).toBe('email_unavailable');
  }
});
