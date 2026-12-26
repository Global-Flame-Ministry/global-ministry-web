import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import AuthShell, { AuthNotice } from '../../components/auth/AuthShell';
import { Button, LinkButton } from '../../components/ui/Button';
import { newsletterApi, type NewsletterConfirmResult } from '../../api/newsletterApi';
import { getErrorMessage } from '../../utils/apiError';
import { BrokenLink } from './BrokenLink';
import { readToken } from './readToken';

/**
 * Opened from the confirmation email. Nothing happens until the person taps the button, so mail
 * scanners that open links can't subscribe anyone. The confirm link works once.
 */
export default function NewsletterConfirm() {
  const [params] = useSearchParams();
  const token = readToken(params);
  const [done, setDone] = useState<NewsletterConfirmResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!token) return <BrokenLink what="“Yes, subscribe me”" />;

  const confirm = async () => {
    setBusy(true);
    setError('');
    try {
      setDone(await newsletterApi.confirm(token));
    } catch (err) {
      setError(getErrorMessage(err, 'We couldn’t confirm that. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <AuthShell title="You’re subscribed">
        <div role="status" className="space-y-4 text-body">
          <p>Thank you! <strong className="text-ink">{done.email}</strong> will get our new posts by email.</p>
          <p>Every email has a link to change what you get or to unsubscribe in one click.</p>
        </div>
        <div className="mt-6 space-y-3">
          <LinkButton to="/blog" block>Read the blog</LinkButton>
          <LinkButton to={`/newsletter/preferences?token=${encodeURIComponent(done.preferencesToken)}`} variant="secondary" block>
            Choose what you get
          </LinkButton>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Confirm your subscription">
      <p className="text-body">Tap the button to start getting new posts from Global Flame Ministry by email.</p>
      {!!error && <div className="mt-4"><AuthNotice tone="danger">{error}</AuthNotice></div>}
      <div className="mt-6 space-y-3">
        <Button block onClick={confirm} loading={busy}>{busy ? 'Confirming…' : 'Yes, subscribe me'}</Button>
        <LinkButton to="/" variant="secondary" block>Not now</LinkButton>
      </div>
    </AuthShell>
  );
}
