import { useId, useState, type FormEvent } from 'react';
import { MailCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { newsletterApi, NEWSLETTER_TOPICS, type NewsletterSource, type NewsletterTopic } from '../../api/newsletterApi';
import { getErrorMessage } from '../../utils/apiError';
import { Button } from '../ui/Button';
import { Container } from '../ui/Layout';
import { cn } from '../ui/cn';
import { CheckEmailModal } from './CheckEmailModal';
import { Confetti } from './Confetti';

type Layout = 'band' | 'card' | 'strip';

type Props = {
  /** band: wide panel with topics (page sections). card: stacked, for sidebars. strip: one line, for the dark footer. */
  layout?: Layout;
  /** Where the sign-up happened; stored with the consent record. */
  source: NewsletterSource;
  heading?: string;
  text?: string;
  /** Band only: no top padding, when it follows a section that already has its own. */
  flushTop?: boolean;
  className?: string;
};

const DEFAULT_HEADING = 'Get new posts and announcements by email';
const DEFAULT_TEXT = 'New posts and church announcements from Global Flame Ministry, straight to your inbox. No spam, ever.';
/** What a new sign-up gets unless they untick it (the band shows the boxes; the others say it in words). */
const DEFAULT_TOPICS: NewsletterTopic[] = ['Blog', 'Announcements'];

/**
 * The newsletter sign-up. Works without signing in: we email a confirmation link and nothing is sent
 * until it is clicked (double opt-in). The answer is the same whether or not the address is already
 * subscribed. A hidden "website" field catches bots; people never see it.
 */
export function NewsletterSignup({ layout = 'band', source, heading = DEFAULT_HEADING, text = DEFAULT_TEXT, flushTop, className }: Props) {
  const id = useId();
  const [email, setEmail] = useState('');
  const [website, setWebsite] = useState('');
  const [topics, setTopics] = useState<NewsletterTopic[]>(DEFAULT_TOPICS);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const [sentTo, setSentTo] = useState('');
  const [celebrate, setCelebrate] = useState(false);
  const [showMail, setShowMail] = useState(false);
  const night = layout === 'strip';
  const withTopics = layout === 'band';

  const toggle = (t: NewsletterTopic) =>
    setTopics((cur) => (cur.includes(t) ? cur.filter((x) => x !== t) : [...cur, t]));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) { setError('Please enter a valid email address.'); return; }
    if (!topics.length) { setError('Choose at least one thing to hear about.'); return; }
    setBusy(true);
    try {
      const res = await newsletterApi.subscribe({ email: email.trim(), topics, source, website: website || undefined });
      setDone(res?.message || 'Thanks! Please check your inbox and tap the link to confirm.');
      setSentTo(email.trim());
      setCelebrate(true);
      setShowMail(true);
    } catch (err) {
      setError(getErrorMessage(err, 'We couldn’t sign you up just now. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  const headingId = `${id}-heading`;
  const emailId = `${id}-email`;
  const errorId = `${id}-error`;

  const consent = (
    <p className={cn('text-xs leading-relaxed', night ? 'text-on-night-muted' : 'text-muted')}>
      By subscribing you agree that Global Flame Ministry may email you new posts and announcements (or what you chose). We’ll send a link to confirm
      first. Unsubscribe any time with one click. See our <Link to="/contact" className="underline underline-offset-2">contact page</Link> for
      questions about your data.
    </p>
  );

  const success = (
    <div role="status" className={cn('flex items-start gap-3', night ? 'text-on-night' : 'text-ink')}>
      <MailCheck className={cn('mt-0.5 size-6 shrink-0', night ? 'text-gold' : 'text-plum')} aria-hidden="true" />
      <div>
        <p className="font-semibold">Almost done</p>
        <p className={cn('mt-1 text-[0.9375rem]', night ? 'text-on-night-muted' : 'text-body')}>{done}</p>
        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
          <button
            type="button"
            onClick={() => setShowMail(true)}
            className={cn('text-sm font-semibold underline underline-offset-4', night ? 'text-gold' : 'text-plum')}
          >
            Open my email
          </button>
          <button
            type="button"
            onClick={() => { setDone(''); setEmail(''); }}
            className={cn('text-sm font-semibold underline underline-offset-4', night ? 'text-on-night' : 'text-plum')}
          >
            Use a different address
          </button>
        </div>
      </div>
    </div>
  );

  const form = (
    <form onSubmit={submit} noValidate aria-labelledby={headingId} className="space-y-4">
      {/* Bots fill every field; people never see this one. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor={`${id}-website`}>Website</label>
        <input id={`${id}-website`} name="website" type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
      </div>
      <div className={cn('flex gap-3', layout === 'card' ? 'flex-col' : 'flex-col sm:flex-row sm:items-end')}>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <label htmlFor={emailId} className={cn('text-sm font-semibold', night ? 'text-on-night' : 'text-ink')}>
            Email address
          </label>
          <input
            id={emailId}
            type="email"
            name="email"
            inputMode="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            className={cn(
              'min-h-11 w-full rounded-md border px-3.5 py-2.5 text-base focus:outline-none focus:ring-2',
              night
                ? 'border-night-line bg-white/5 text-on-night placeholder:text-on-night-muted/70 focus:border-gold focus:ring-gold/30'
                : 'border-control bg-surface text-ink placeholder:text-muted/80 focus:border-plum focus:ring-plum/25',
            )}
          />
        </div>
        <Button type="submit" loading={busy} variant={night ? 'on-night' : 'primary'} block={layout === 'card'} className="sm:shrink-0">
          {busy ? 'Subscribing…' : 'Subscribe'}
        </Button>
      </div>
      {!!withTopics && (
        <fieldset>
          <legend className="text-sm font-semibold text-ink">Email me about</legend>
          <div className="mt-2 flex flex-wrap gap-x-6 gap-y-2">
            {NEWSLETTER_TOPICS.map((t) => (
              <label key={t.value} className="flex items-center gap-2 text-[0.9375rem] text-body">
                <input
                  type="checkbox"
                  checked={topics.includes(t.value)}
                  onChange={() => toggle(t.value)}
                  className="size-5 rounded border-control accent-[var(--color-plum)]"
                />
                {t.label}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {!!error && (
        <p id={errorId} role="alert" className={cn('text-sm font-medium', night ? 'text-[#ffb4a8]' : 'text-danger')}>
          {error}
        </p>
      )}
      {consent}
    </form>
  );

  const body = (
    <>
      {done ? success : form}
      {!!celebrate && <Confetti onDone={() => setCelebrate(false)} />}
      <CheckEmailModal open={showMail} email={sentTo} onClose={() => setShowMail(false)} />
    </>
  );

  if (layout === 'strip') {
    return (
      <section aria-labelledby={headingId} className={cn('relative border-b border-night-line', className)}>
        <Container className="grid gap-6 py-10 lg:grid-cols-12 lg:items-center lg:gap-8">
          <div className="lg:col-span-5">
            <h2 id={headingId} className="text-xl font-bold text-on-night sm:text-2xl">{heading}</h2>
            <p className="mt-2 max-w-md text-[0.9375rem] text-on-night-muted">{text}</p>
          </div>
          <div className="lg:col-span-7">{body}</div>
        </Container>
      </section>
    );
  }

  if (layout === 'card') {
    return (
      <section aria-labelledby={headingId} className={cn('relative rounded-lg border border-line bg-plum-tint p-6', className)}>
        <h2 id={headingId} className="text-lg font-bold text-ink">{heading}</h2>
        <p className="mt-2 mb-4 text-[0.9375rem] text-body">{text}</p>
        {body}
      </section>
    );
  }

  return (
    <section aria-labelledby={headingId} className={cn('relative pb-[var(--section-y-sm)]', !flushTop && 'pt-[var(--section-y-sm)]', className)}>
      <Container>
        <div className="grid gap-8 rounded-xl border border-line bg-plum-tint p-6 sm:p-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <h2 id={headingId} className="text-2xl sm:text-[2rem]">{heading}</h2>
            <p className="mt-3 text-body">{text}</p>
          </div>
          <div className="lg:col-span-7">{body}</div>
        </div>
      </Container>
    </section>
  );
}

export default NewsletterSignup;
