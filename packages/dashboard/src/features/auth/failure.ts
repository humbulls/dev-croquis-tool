import { t } from '../../lib/i18n';
import { AuthError } from '../../lib/session';

/** What to show when an auth request fails: rate limits, the server's reason, or a generic error. */
export function failureText(error: unknown): string {
  if (!(error instanceof AuthError)) return t('common.unknownError');
  // Croquis and Better Auth both answer 429, but only Croquis adds a code.
  if (error.status === 429) return t('auth.rateLimited');
  return error.message || t('common.unknownError');
}
