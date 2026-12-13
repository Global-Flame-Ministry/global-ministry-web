import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { authApi } from '../../api/authApi';
import { getErrorMessage } from '../../utils/apiError';
import AuthShell from '../../components/auth/AuthShell';
import { LinkButton } from '../../components/ui/Button';
import { Spinner } from '../../components/ui/States';

type State = { kind: 'working' } | { kind: 'done'; message: string } | { kind: 'failed'; message: string };

/**
 * Target of the emailed confirmation link (#15, AUTH-006). The token is sent with a POST from here,
 * so mail-client link scanners that "click" links can't confirm accounts on their own.
 */
export default function ConfirmEmailPage() {
  const [params] = useSearchParams();
  const email = params.get('email') ?? '';
  const token = params.get('token') ?? '';
  const [state, setState] = useState<State>(() =>
    email && token ? { kind: 'working' } : { kind: 'failed', message: 'This confirmation link is incomplete. Ask for a new one below.' },
  );
  const sent = useRef(false); // React StrictMode runs effects twice in development

  useEffect(() => {
    if (!email || !token || sent.current) return;
    sent.current = true;
    authApi
      .confirmEmail({ email, token })
      .then((res) => setState({ kind: 'done', message: res.data?.data?.message ?? 'Your email is confirmed. You can now sign in.' }))
      .catch((err) => setState({ kind: 'failed', message: getErrorMessage(err, 'We could not confirm your email. Ask for a new link below.') }));
  }, [email, token]);

  const title = state.kind === 'working' ? 'Confirming your email…' : state.kind === 'done' ? 'Email confirmed' : 'We couldn’t confirm your email';
  return (
    <AuthShell title={title}>
      <div role="status" aria-live="polite">
        {state.kind === 'working' && <Spinner label="Confirming your email" />}
        {state.kind === 'done' && (
          <>
            <p className="text-body">{state.message}</p>
            <LinkButton to="/login" block className="mt-6">Sign in</LinkButton>
          </>
        )}
        {state.kind === 'failed' && (
          <>
            <p className="text-body">{state.message}</p>
            <LinkButton to={email ? `/resend-confirmation?email=${encodeURIComponent(email)}` : '/resend-confirmation'} block className="mt-6">
              Send me a new link
            </LinkButton>
          </>
        )}
      </div>
    </AuthShell>
  );
}
