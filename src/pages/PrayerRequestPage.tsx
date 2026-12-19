import { useRef, useState, type ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import SEO from '../components/SEO';
import { mediaApi } from '../api/mediaApi';
import { prayerApi } from '../api/prayerApi';
import { useAuth } from '../context/useAuthContext';
import { getErrorMessage } from '../utils/apiError';
import { Container, Section } from '../components/ui/Layout';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ChoiceGroup, SelectField, TextArea, TextField } from '../components/ui/Field';
import { notify } from '../components/ui/notify';
import { PageHeader } from '../components/ui/Page';
import TurnstileWidget from '../components/ui/TurnstileWidget';
import { useTurnstileReady } from '../security/useTurnstileReady';

const TOPICS = [
  'Healing & Health',
  'Family & Relationships',
  'Financial Breakthrough',
  'Spiritual Growth',
  'Career & Purpose',
  'Marriage & Fertility',
  'Grief & Loss',
  'Deliverance & Freedom',
  'Salvation of Loved Ones',
  'Other',
];

// Same limits the API enforces for prayer attachments.
const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

const schema = z.object({
  name: z.string().trim().min(2, 'Enter your full name'),
  email: z.string().trim().min(1, 'Enter your email address').email('Enter a full email address, like name@example.com'),
  phone: z.string().trim().optional(),
  preferredContact: z.enum(['Email', 'Phone']),
  topic: z.string().optional(),
  content: z.string().trim().min(5, 'Write at least a few words so we know how to pray'),
});
type PrayerForm = z.infer<typeof schema>;

const PROMISES = [
  { title: 'Confidential', body: 'Only our pastoral prayer team sees what you share.' },
  { title: 'Prayed over personally', body: 'A member of our team prays over each request.' },
  { title: 'Followed up', body: 'We reach out to pray with you, usually within 48 hours.' },
];

function Attachment({ signedIn, url, name, onChange }: { signedIn: boolean; url: string; name: string; onChange: (url: string, name: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  if (!signedIn) {
    return (
      <div>
        <p className="text-[0.9375rem] font-semibold text-ink">Attachment</p>
        <p className="mt-1 text-[0.9375rem] text-body">
          <Link to="/login" state={{ from: '/prayer-request' }} className="font-medium text-plum underline underline-offset-4">Sign in</Link> to attach a file. You can still send your request without one.
        </p>
      </div>
    );
  }

  const pick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (input.current) input.current.value = '';
    if (!file) return;
    setError('');
    if (file.size > MAX_BYTES) return setError('That file is larger than 5 MB. Choose a smaller one.');
    if (!ALLOWED.includes(file.type)) return setError('Choose a JPG, PNG, WEBP or PDF file.');
    setUploading(true);
    try {
      const res = await mediaApi.uploadPrayerAttachment(file);
      const u = res.data?.data?.url;
      if (!u) throw new Error('Upload failed');
      onChange(u, file.name);
    } catch (err) {
      setError(getErrorMessage(err, 'We couldn’t upload that file. Please try again.'));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <label htmlFor="prayer-file" className="text-[0.9375rem] font-semibold text-ink">Attachment</label>
      <p id="prayer-file-hint" className="text-sm text-muted">Optional. JPG, PNG, WEBP or PDF, up to 5 MB.</p>
      {url ? (
        <div className="mt-2 flex items-center justify-between gap-3 rounded-md border border-line bg-subtle px-4 py-3">
          <span className="min-w-0 truncate text-[0.9375rem] text-ink">{name}</span>
          <Button variant="ghost" size="sm" onClick={() => onChange('', '')}>Remove<span className="sr-only"> {name}</span></Button>
        </div>
      ) : (
        <div className="mt-2">
          <input ref={input} id="prayer-file" type="file" accept={ALLOWED.join(',')} onChange={pick} aria-describedby={`prayer-file-hint${error ? ' prayer-file-error' : ''}`} className="sr-only" />
          <Button variant="secondary" loading={uploading} onClick={() => input.current?.click()}>Choose a file</Button>
        </div>
      )}
      {!!error && <p id="prayer-file-error" role="alert" className="mt-1.5 text-sm font-medium text-danger">{error}</p>}
    </div>
  );
}

export default function PrayerRequestPage() {
  const botReady = useTurnstileReady('prayer');
  const { isAuthenticated, user } = useAuth();
  const signedIn = !!(isAuthenticated && user);
  const [attachment, setAttachment] = useState({ url: '', name: '' });
  const [done, setDone] = useState<{ token: string; email: string } | null>(null);

  const defaults = (): PrayerForm => ({
    name: signedIn ? `${user?.firstName ?? ''} ${user?.lastName ?? ''}`.trim() : '',
    email: signedIn ? user?.email ?? '' : '',
    phone: '',
    preferredContact: 'Email',
    topic: '',
    content: '',
  });
  const { register, handleSubmit, reset, setError, formState: { errors, isSubmitting } } = useForm<PrayerForm>({
    resolver: zodResolver(schema),
    defaultValues: defaults(),
  });

  const onSubmit = async (v: PrayerForm) => {
    try {
      const res = await prayerApi.create({
        name: v.name.trim(),
        email: v.email.trim(),
        phoneNumber: v.phone?.trim() || undefined,
        preferredContact: v.preferredContact,
        topic: v.topic || undefined,
        content: v.content.trim(),
        attachment: attachment.url || undefined,
      });
      if (res.data.isSuccess && res.data.data) {
        setDone({ token: res.data.data.anonymousToken, email: v.email.trim() });
        window.scrollTo({ top: 0 });
      } else {
        setError('root', { message: res.data.message || 'We couldn’t send your request. Please try again.' });
      }
    } catch (err) {
      setError('root', { message: getErrorMessage(err, 'We couldn’t send your request. Please try again.') });
    }
  };

  const copy = async () => {
    if (!done) return;
    try {
      await navigator.clipboard.writeText(done.token);
      notify.success('Reference copied');
    } catch {
      notify.error('Could not copy. Please copy it by hand.');
    }
  };

  return (
    <>
      <SEO page="/prayer-request" />
      <PageHeader
        crumbs={[{ to: '/', label: 'Home' }]}
        crumbLabel="Prayer request"
        eyebrow="Prayer request"
        title="We believe with you"
        lead="Your request is received with care and taken before God by our prayer team. Everything you share here is confidential."
      />
      <Section>
        <Container className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-7">
            <Card padding="lg">
              {done ? (
                <div role="status">
                  <h2 className="text-2xl">Request received</h2>
                  <p className="mt-3 text-body">
                    We are standing in faith with you. Our prayer team has your request and will bring it before God. We’ll follow up with
                    you at <strong className="font-semibold text-ink">{done.email}</strong>, usually within 48 hours.
                  </p>
                  <div className="mt-6 rounded-md border border-line bg-subtle p-4">
                    <p className="text-sm font-semibold text-ink">Your reference</p>
                    <p className="text-sm text-muted">Quote it if you contact us about this request.</p>
                    <div className="mt-2 flex flex-wrap items-center gap-3">
                      <code className="break-all rounded bg-surface px-2 py-1 text-sm text-ink">{done.token}</code>
                      <Button size="sm" variant="secondary" onClick={copy} aria-label="Copy reference">Copy</Button>
                    </div>
                  </div>
                  <Button
                    variant="secondary"
                    className="mt-6"
                    onClick={() => { setDone(null); setAttachment({ url: '', name: '' }); reset(defaults()); }}
                  >
                    Send another request
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit(onSubmit)} noValidate aria-label="Prayer request" className="space-y-6">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <TextField label="Full name" required autoComplete="name" readOnly={signedIn} error={errors.name?.message} {...register('name')} />
                    <TextField label="Email address" required type="email" autoComplete="email" readOnly={signedIn} error={errors.email?.message} {...register('email')} />
                  </div>
                  <TextField label="Phone number" hint="Optional" type="tel" autoComplete="tel" placeholder="+234 800 000 0000" {...register('phone')} />
                  <ChoiceGroup
                    legend="How should we follow up?"
                    options={[{ value: 'Email', label: 'By email' }, { value: 'Phone', label: 'By phone' }]}
                    {...register('preferredContact')}
                  />
                  <SelectField label="Topic" hint="Optional" {...register('topic')}>
                    <option value="">Choose a topic</option>
                    {TOPICS.map((t) => <option key={t} value={t}>{t}</option>)}
                  </SelectField>
                  <TextArea label="Your prayer request" required rows={6} placeholder="Share what’s on your heart" error={errors.content?.message} {...register('content')} />
                  <Attachment signedIn={signedIn} url={attachment.url} name={attachment.name} onChange={(url, name) => setAttachment({ url, name })} />
                  {!!errors.root?.message && <p role="alert" className="rounded-md bg-danger-tint px-4 py-3 text-[0.9375rem] font-medium text-danger">{errors.root.message}</p>}
                  <TurnstileWidget action="prayer" />
                  <Button type="submit" size="lg" loading={isSubmitting} disabled={!botReady} className="w-full sm:w-auto">Send prayer request</Button>
                </form>
              )}
            </Card>
          </div>
          <aside className="lg:col-span-5">
            <ul className="divide-y divide-line border-y border-line">
              {PROMISES.map((p) => (
                <li key={p.title} className="py-5">
                  <h2 className="text-lg font-semibold">{p.title}</h2>
                  <p className="mt-1 text-body">{p.body}</p>
                </li>
              ))}
            </ul>
            <p className="mt-6 text-[0.9375rem] text-body">
              Prefer to talk to someone? <Link to="/counselling" className="font-medium text-plum underline underline-offset-4">Book a counselling session</Link>.
            </p>
          </aside>
        </Container>
      </Section>
    </>
  );
}
