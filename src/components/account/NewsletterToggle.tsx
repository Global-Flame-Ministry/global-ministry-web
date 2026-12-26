import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Mail } from 'lucide-react';
import { useState } from 'react';
import { newsletterApi } from '../../api/newsletterApi';
import { getErrorMessage } from '../../utils/apiError';
import { Card } from '../ui/Card';
import { Switch } from '../ui/Switch';
import { notify } from '../ui/notify';

const KEY = ['account', 'newsletter'] as const;

/**
 * "Send me updates" on the account page: the same newsletter subscription as the sign-up form,
 * linked to this account's (confirmed) email address. No extra confirmation email is needed:
 * the address was confirmed when the account was.
 */
export default function NewsletterToggle() {
  const qc = useQueryClient();
  const state = useQuery({ queryKey: KEY, queryFn: newsletterApi.getAccount });
  const [busy, setBusy] = useState(false);
  const on = !!state.data?.subscribed;

  const toggle = async () => {
    setBusy(true);
    try {
      const res = await newsletterApi.setAccount(!on);
      qc.setQueryData(KEY, res);
      notify.success(res?.subscribed ? 'You’ll get new posts by email' : 'Emails about new posts are off');
    } catch (err) {
      notify.error(getErrorMessage(err, 'We couldn’t save that. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card padding="lg">
      <h2 className="text-xl">Emails from us</h2>
      <div className="mt-4">
        <Switch checked={on} onToggle={toggle} disabled={busy || state.isLoading || state.isError}>
          <Mail className="size-4 text-plum" aria-hidden="true" />
          <span className="font-semibold text-ink">Send me updates</span>
        </Switch>
        <p className="mt-2 text-sm text-muted">
          New blog posts from Global Flame Ministry, sent to your account’s email address. Every email has a one-click
          unsubscribe. Emails about your account and anything you send us still arrive either way.
        </p>
        {!!state.isError && <p className="mt-2 text-sm text-danger">We couldn’t load this setting. Please refresh the page.</p>}
      </div>
    </Card>
  );
}
