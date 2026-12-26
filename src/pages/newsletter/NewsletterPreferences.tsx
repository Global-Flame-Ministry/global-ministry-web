import { useEffect, useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import AuthShell, { AuthNotice } from '../../components/auth/AuthShell';
import { Button, LinkButton } from '../../components/ui/Button';
import { TextField } from '../../components/ui/Field';
import { Skeleton } from '../../components/ui/States';
import { newsletterApi, NEWSLETTER_TOPICS, type NewsletterTopic } from '../../api/newsletterApi';
import { getErrorMessage } from '../../utils/apiError';
import { BrokenLink } from './BrokenLink';
import { readToken } from './readToken';

/** Opened from "Choose what you get" in a newsletter email: name and topics, no sign-in. */
export default function NewsletterPreferences() {
  const [params] = useSearchParams();
  const token = readToken(params);
  const prefs = useQuery({
    queryKey: ['newsletter', 'preferences', token],
    queryFn: () => newsletterApi.getPreferences(token),
    enabled: !!token,
    retry: false,
  });
  const [name, setName] = useState('');
  const [topics, setTopics] = useState<NewsletterTopic[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (prefs.data) { setName(prefs.data.name ?? ''); setTopics(prefs.data.topics); }
  }, [prefs.data]);

  if (!token) return <BrokenLink what="“Choose what you get”" />;
  if (prefs.isError) return <BrokenLink what="“Choose what you get”" />;

  const toggle = (t: NewsletterTopic) => {
    setSaved(false);
    setTopics((cur) => (cur.includes(t) ? cur.filter((x) => x !== t) : [...cur, t]));
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!topics.length) { setError('Choose at least one. To stop all emails, use “Unsubscribe” in any of our emails.'); return; }
    setBusy(true);
    setError('');
    try {
      await newsletterApi.savePreferences(token, { name: name.trim() || null, topics });
      setSaved(true);
    } catch (err) {
      setError(getErrorMessage(err, 'We couldn’t save that. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  const p = prefs.data;
  return (
    <AuthShell title="Choose what you get" description={p ? <>Emails go to <strong className="text-ink">{p.email}</strong>.</> : undefined}>
      {!p ? (
        <div className="space-y-3" aria-busy="true" aria-label="Loading your choices">
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : (
        <form onSubmit={save} className="space-y-5" noValidate>
          {p.status !== 'Active' && (
            <AuthNotice tone="warning">
              {p.status === 'Unsubscribed'
                ? 'You’re unsubscribed, so we aren’t sending you anything. Sign up again at the bottom of any page to come back.'
                : 'You haven’t confirmed yet: tap the link in the email we sent you first.'}
            </AuthNotice>
          )}
          <TextField label="First name (optional)" value={name} maxLength={100} autoComplete="given-name" onChange={(e) => { setName(e.target.value); setSaved(false); }} />
          <fieldset>
            <legend className="text-sm font-semibold text-ink">Email me about</legend>
            <div className="mt-3 space-y-3">
              {NEWSLETTER_TOPICS.map((t) => (
                <label key={t.value} className="flex items-center gap-3 text-base text-body">
                  <input type="checkbox" checked={topics.includes(t.value)} onChange={() => toggle(t.value)} className="size-5 rounded border-control accent-[var(--color-plum)]" />
                  {t.label}
                </label>
              ))}
            </div>
          </fieldset>
          {!!error && <AuthNotice tone="danger">{error}</AuthNotice>}
          {!!saved && <AuthNotice tone="success">Saved. Thank you!</AuthNotice>}
          <div className="space-y-3">
            <Button type="submit" block loading={busy}>{busy ? 'Saving…' : 'Save my choices'}</Button>
            <LinkButton to="/" variant="secondary" block>Go to the website</LinkButton>
          </div>
        </form>
      )}
    </AuthShell>
  );
}
