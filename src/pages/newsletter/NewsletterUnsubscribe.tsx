import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import AuthShell, { AuthNotice } from '../../components/auth/AuthShell';
import { Button, LinkButton } from '../../components/ui/Button';
import { newsletterApi } from '../../api/newsletterApi';
import { getErrorMessage } from '../../utils/apiError';
import { BrokenLink } from './BrokenLink';
import { readToken } from './readToken';

type Step = 'ask' | 'unsubscribed' | 'resubscribed';

/**
 * Opened from "Unsubscribe" in a newsletter email. One tap, no sign-in. (Mail apps that support
 * one-click unsubscribe use the List-Unsubscribe header instead and never open this page.)
 * Coming back sends a fresh confirmation email: nobody is re-added without confirming.
 */
export default function NewsletterUnsubscribe() {
  const [params] = useSearchParams();
  const token = readToken(params);
  const [step, setStep] = useState<Step>('ask');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  if (!token) return <BrokenLink what="“Unsubscribe”" />;

  const run = async (action: () => Promise<unknown>, next: Step) => {
    setBusy(true);
    setError('');
    try {
      const res = await action();
      if (res && typeof res === 'object' && 'message' in res) setMessage(String((res as { message: string }).message));
      setStep(next);
    } catch (err) {
      setError(getErrorMessage(err, 'We couldn’t do that. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  const title = step === 'ask' ? 'Unsubscribe from our emails?' : step === 'unsubscribed' ? 'You’re unsubscribed' : 'Check your inbox';

  return (
    <AuthShell title={title}>
      <div role="status" aria-live="polite" className="space-y-4 text-body">
        {step === 'ask' && <p>You’ll stop getting new-post emails from Global Flame Ministry. You can come back any time.</p>}
        {step === 'unsubscribed' && (
          <p>We won’t email you about new posts any more. Emails about your own account, if you have one, still arrive.</p>
        )}
        {step === 'resubscribed' && <p>{message || 'We’ve sent you a link. Tap it to start getting our emails again.'}</p>}
      </div>
      {!!error && <div className="mt-4"><AuthNotice tone="danger">{error}</AuthNotice></div>}
      <div className="mt-6 space-y-3">
        {step === 'ask' && (
          <Button block onClick={() => run(() => newsletterApi.unsubscribe(token), 'unsubscribed')} loading={busy}>
            {busy ? 'Unsubscribing…' : 'Unsubscribe'}
          </Button>
        )}
        {step === 'unsubscribed' && (
          <Button block variant="secondary" onClick={() => run(() => newsletterApi.resubscribe(token), 'resubscribed')} loading={busy}>
            {busy ? 'Sending…' : 'I changed my mind: resubscribe'}
          </Button>
        )}
        <LinkButton to="/" variant={step === 'ask' ? 'secondary' : 'primary'} block>Go to the website</LinkButton>
      </div>
    </AuthShell>
  );
}
