import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import AuthShell, { AuthNotice } from '../components/auth/AuthShell';
import { Button, LinkButton } from '../components/ui/Button';
import api from '../api/axios';
import { getErrorMessage } from '../utils/apiError';

/**
 * Opened from "Stop these emails" in a new event / book email. The link carries the
 * member's id and a signed token, so no sign-in is needed. Nothing changes until the person taps
 * the button (mail scanners that open links must not unsubscribe anyone).
 */
export default function EmailPreferences() {
  const [params] = useSearchParams();
  const userId = params.get('u') ?? '';
  const token = params.get('t') ?? '';
  const [subscribed, setSubscribed] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const save = async (value: boolean) => {
    setBusy(true);
    setError('');
    try {
      await api.put('/api/email-preferences', { userId, token, subscribed: value });
      setSubscribed(value);
    } catch (err) {
      setError(getErrorMessage(err, 'We couldn’t save that. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  if (!userId || !token) {
    return (
      <AuthShell title="This link isn’t complete">
        <p className="text-body">Please open the “Stop these emails” link from your latest email again.</p>
        <LinkButton to="/" variant="secondary" block className="mt-6">Go to the website</LinkButton>
      </AuthShell>
    );
  }

  const title = subscribed === false ? 'You won’t get these emails any more' : subscribed === true ? 'Emails are back on' : 'Emails about new posts';

  return (
    <AuthShell title={title}>
      <div role="status" aria-live="polite" className="space-y-4">
        {subscribed === null && (
          <p className="text-body">
            We email members when a new event or book goes up on our website. (New blog posts have their own newsletter, with an unsubscribe link in each email.) Would you like to stop these emails?
            You’ll still get emails about your own account and anything you send us.
          </p>
        )}
        {subscribed === false && (
          <p className="text-body">Done. Changed your mind? You can turn them back on below at any time.</p>
        )}
        {subscribed === true && <p className="text-body">You’ll hear from us when something new goes up. God bless you.</p>}
        {!!error && <AuthNotice tone="danger">{error}</AuthNotice>}
      </div>
      <div className="mt-6 space-y-3">
        {subscribed !== false ? (
          subscribed === null && <Button block onClick={() => save(false)} disabled={busy}>{busy ? 'Saving…' : 'Stop these emails'}</Button>
        ) : (
          <Button block variant="secondary" onClick={() => save(true)} disabled={busy}>{busy ? 'Saving…' : 'Turn them back on'}</Button>
        )}
        <LinkButton to="/" variant={subscribed === null ? 'secondary' : 'primary'} block>Go to the website</LinkButton>
      </div>
    </AuthShell>
  );
}
