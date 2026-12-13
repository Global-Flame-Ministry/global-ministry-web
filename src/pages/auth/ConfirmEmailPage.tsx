import { useEffect, useRef, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, AlertTriangle, Loader } from 'lucide-react';
import { authApi } from '../../api/authApi';
import { getErrorMessage } from '../../utils/apiError';
import { responsive } from '../../utils/responsiveImage';
import ResponsiveImage from '../../components/ResponsiveImage';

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

  return (
    <div className="min-h-screen bg-white flex items-center justify-center px-4 py-16">
      <Helmet>
        <title>Confirm your email | Global Flame Ministry</title>
        <meta name="robots" content="noindex" />
      </Helmet>
      <div className="w-full max-w-md text-center">
        <ResponsiveImage image={responsive('flames.jpg')} alt="Global Flame Ministry" className="w-14 h-14 rounded-full mx-auto mb-6 object-cover" />
        <div role="status" aria-live="polite">
          {state.kind === 'working' && (
            <>
              <Loader className="w-8 h-8 mx-auto mb-4 animate-spin text-fuchsia-600" aria-hidden="true" />
              <h1 className="text-xl font-bold text-slate-900">Confirming your email…</h1>
            </>
          )}
          {state.kind === 'done' && (
            <>
              <CheckCircle2 className="w-10 h-10 mx-auto mb-4 text-emerald-600" aria-hidden="true" />
              <h1 className="text-xl font-bold text-slate-900 mb-2">Email confirmed</h1>
              <p className="text-slate-600 mb-6">{state.message}</p>
              <Link to="/login" className="inline-block px-6 py-3 bg-fuchsia-600 hover:bg-fuchsia-500 text-white text-sm font-bold rounded-xl">
                Sign in
              </Link>
            </>
          )}
          {state.kind === 'failed' && (
            <>
              <AlertTriangle className="w-10 h-10 mx-auto mb-4 text-amber-500" aria-hidden="true" />
              <h1 className="text-xl font-bold text-slate-900 mb-2">We couldn't confirm your email</h1>
              <p className="text-slate-600 mb-6">{state.message}</p>
              <Link
                to={email ? `/resend-confirmation?email=${encodeURIComponent(email)}` : '/resend-confirmation'}
                className="inline-block px-6 py-3 bg-fuchsia-600 hover:bg-fuchsia-500 text-white text-sm font-bold rounded-xl"
              >
                Send me a new link
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
