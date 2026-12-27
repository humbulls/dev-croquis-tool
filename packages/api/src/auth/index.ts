import { waitUntil } from 'cloudflare:workers';
import { APIError, betterAuth } from 'better-auth';
import { runtimeConfig } from '../config';
import type { Env } from '../env';
import { hashPassword, verifyPassword } from '../security/crypto';
import { sendEmail } from '../services/email';
import { coreSchemaOptions } from './schema-options';

export interface AuthOptions {
  /**
   * Allows creating an account without an invitation. Only /setup passes
   * this, after it has verified ADMIN_TOKEN and that no user exists yet.
   */
  bootstrap?: boolean;
  /** Receives password-reset links instead of emailing them (operator-issued resets). */
  onResetLink?: (url: string) => void;
}

/**
 * Better Auth handles identity only: email/password (and optional GitHub or
 * Google) sign-in, sessions and password changes. Tenancy — workspaces,
 * members, invitations, API keys — is Croquis code, so the whole API shares
 * one permission model and one OpenAPI contract.
 */
export function createAuth(env: Env, requestOrigin: string, options: AuthOptions = {}) {
  if (!env.AUTH_SECRET || env.AUTH_SECRET.length < 32) {
    throw new Error('AUTH_SECRET must be set to a random string of at least 32 characters');
  }
  const config = runtimeConfig(env);

  const baseURL = config.publicUrl ?? requestOrigin;

  const socialProviders: Parameters<typeof betterAuth>[0]['socialProviders'] = {};
  if (env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET) {
    socialProviders.github = {
      clientId: env.GITHUB_CLIENT_ID,
      clientSecret: env.GITHUB_CLIENT_SECRET,
    };
  }
  if (env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) {
    socialProviders.google = {
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
    };
  }

  return betterAuth({
    appName: 'Croquis',
    baseURL,
    basePath: '/api/auth',
    secret: env.AUTH_SECRET,
    database: env.DB,
    trustedOrigins: config.trustedOrigins,
    ...coreSchemaOptions,
    emailAndPassword: {
      enabled: true,
      autoSignIn: true,
      minPasswordLength: 8,
      maxPasswordLength: 200,
      // Workers bill CPU time; native PBKDF2 (Web Crypto) is far cheaper than
      // the default pure-JS scrypt while remaining a salted, slow hash.
      password: {
        hash: hashPassword,
        verify: ({ hash, password }) => verifyPassword(password, hash),
      },
      resetPasswordTokenExpiresIn: 60 * 60,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url: link }) => {
        // `redirectTo` is optional in the API, but a link without it leads nowhere.
        const target = new URL(link);
        if (!target.searchParams.get('callbackURL'))
          target.searchParams.set('callbackURL', `${baseURL}/reset-password`);
        const url = target.toString();
        if (options.onResetLink) {
          options.onResetLink(url);
          return;
        }
        const delivered = await sendEmail(env, {
          to: user.email,
          subject: 'Reset your Croquis password',
          text: `Someone asked to reset the password for ${user.email}.\n\nChoose a new password (the link is valid for one hour):\n${url}\n\nIf this wasn't you, ignore this email.`,
        });
        // The response must stay the same whether or not the account exists, so
        // a mail the provider refuses is reported to the operator, not to the
        // requester. Outages are caught for everyone before this (see app.ts).
        if (!delivered) console.error('password reset email could not be delivered');
      },
    },
    socialProviders,
    session: {
      ...coreSchemaOptions.session,
      // Saves a D1 read on most requests; revocation takes effect within 5 min.
      cookieCache: { enabled: true, maxAge: 5 * 60 },
    },
    advanced: {
      database: { generateId: () => crypto.randomUUID() },
      // Reset emails go out after the response: waiting for the mail provider
      // only when the account exists would reveal that it does.
      backgroundTasks: { handler: waitUntil },
      ipAddress: { ipAddressHeaders: ['cf-connecting-ip', 'x-forwarded-for'] },
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user) => {
            if (options.bootstrap || config.signupMode === 'open') return;
            const invitation = await env.DB.prepare(
              `SELECT 1 FROM workspace_invitations
                WHERE email = ? AND status = 'pending' AND expires_at > ?`,
            )
              .bind(user.email.toLowerCase(), Date.now())
              .first();
            if (!invitation) {
              throw new APIError('FORBIDDEN', {
                code: 'SIGNUP_REQUIRES_INVITATION',
                message: 'This instance only accepts sign-ups from invited email addresses.',
              });
            }
          },
        },
      },
    },
  });
}

export type Auth = ReturnType<typeof createAuth>;

const cache = new WeakMap<Env, Map<string, Auth>>();

/**
 * The default auth instance, reused across requests in the same isolate
 * (building Better Auth is not free). Instances with options are never cached.
 */
export function getAuth(env: Env, requestOrigin: string): Auth {
  let byOrigin = cache.get(env);
  if (!byOrigin) {
    byOrigin = new Map();
    cache.set(env, byOrigin);
  }
  let auth = byOrigin.get(requestOrigin);
  if (!auth) {
    auth = createAuth(env, requestOrigin);
    byOrigin.set(requestOrigin, auth);
  }
  return auth;
}
