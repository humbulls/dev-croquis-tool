import { useState } from 'preact/hooks';
import { useLocation } from 'preact-iso';
import { t } from '../../lib/i18n';
import { AuthError, instance, requestPasswordReset, resetPassword } from '../../lib/session';
import { Button } from '../../ui/Button';
import { Callout } from '../../ui/Display';
import { Field, Input } from '../../ui/Form';
import { failureText } from './failure';

export function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const canEmail = instance.value?.email_enabled ?? false;
  return (
    <form
      class="c-auth__card"
      onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        setFailure(null);
        try {
          await requestPasswordReset(
            String(new FormData(event.currentTarget as HTMLFormElement).get('email')),
          );
          setSent(true);
        } catch (error) {
          const outage = error instanceof AuthError && error.code === 'email_unavailable';
          setFailure(outage ? t('auth.forgotFailed') : failureText(error));
        } finally {
          setBusy(false);
        }
      }}
    >
      <div class="o-stack o-stack--xs">
        <h2>{t('auth.forgotTitle')}</h2>
        <p class="u-secondary u-text-sm">
          {canEmail ? t('auth.forgotIntro') : t('auth.forgotNoEmail')}
        </p>
      </div>
      {failure ? <Callout tone="danger">{failure}</Callout> : null}
      {/* The server never says whether the account exists. */}
      {sent ? <Callout tone="info">{t('auth.forgotSent')}</Callout> : null}
      {canEmail && !sent ? (
        <>
          <Field label={t('common.email')}>
            {(id) => (
              <Input id={id} name="email" type="email" required autoComplete="email" autoFocus />
            )}
          </Field>
          <Button type="submit" variant="primary" size="lg" block loading={busy}>
            {t('auth.sendLink')}
          </Button>
        </>
      ) : null}
      <a href="/sign-in" class="u-text-sm">
        {t('auth.backToSignIn')}
      </a>
    </form>
  );
}

export function ResetPasswordPage() {
  const { query } = useLocation();
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'invalid'>(
    query.token && !query.error ? 'idle' : 'invalid',
  );
  const [failure, setFailure] = useState<string | null>(null);
  return (
    <form
      class="c-auth__card"
      onSubmit={async (event) => {
        event.preventDefault();
        setState('busy');
        setFailure(null);
        try {
          await resetPassword(
            query.token ?? '',
            String(new FormData(event.currentTarget as HTMLFormElement).get('password')),
          );
          setState('done');
        } catch (error) {
          // Only a rejected token makes the link useless; anything else can be retried.
          const invalid = error instanceof AuthError && error.code === 'INVALID_TOKEN';
          setState(invalid ? 'invalid' : 'idle');
          if (!invalid) {
            setFailure(failureText(error));
          }
        }
      }}
    >
      <h2>{t('auth.resetTitle')}</h2>
      {state === 'invalid' ? <Callout tone="danger">{t('auth.resetInvalid')}</Callout> : null}
      {failure ? <Callout tone="danger">{failure}</Callout> : null}
      {state === 'done' ? <Callout tone="success">{t('auth.resetDone')}</Callout> : null}
      {state === 'idle' || state === 'busy' ? (
        <>
          <Field label={t('account.newPassword')} hint={t('auth.passwordHint')}>
            {(id) => (
              <Input
                id={id}
                name="password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                autoFocus
              />
            )}
          </Field>
          <Button type="submit" variant="primary" size="lg" block loading={state === 'busy'}>
            {t('auth.resetSubmit')}
          </Button>
        </>
      ) : null}
      <a href="/sign-in" class="u-text-sm">
        {t('auth.backToSignIn')}
      </a>
    </form>
  );
}
