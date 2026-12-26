import { useState } from 'preact/hooks';
import { useLocation } from 'preact-iso';
import { t } from '../../lib/i18n';
import { AuthError, instance, requestPasswordReset, resetPassword } from '../../lib/session';
import { Button } from '../../ui/Button';
import { Callout } from '../../ui/Display';
import { Field, Input } from '../../ui/Form';

export function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const canEmail = instance.value?.email_enabled ?? false;
  return (
    <form
      class="c-auth__card"
      onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        try {
          await requestPasswordReset(
            String(new FormData(event.currentTarget as HTMLFormElement).get('email')),
          );
        } finally {
          setSent(true);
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
      {sent ? <Callout tone="success">{t('auth.forgotSent')}</Callout> : null}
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
  return (
    <form
      class="c-auth__card"
      onSubmit={async (event) => {
        event.preventDefault();
        setState('busy');
        try {
          await resetPassword(
            query.token ?? '',
            String(new FormData(event.currentTarget as HTMLFormElement).get('password')),
          );
          setState('done');
        } catch (error) {
          setState(error instanceof AuthError ? 'invalid' : 'idle');
        }
      }}
    >
      <h2>{t('auth.resetTitle')}</h2>
      {state === 'invalid' ? <Callout tone="danger">{t('auth.resetInvalid')}</Callout> : null}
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
