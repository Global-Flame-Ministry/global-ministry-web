import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import SEO from '../components/SEO';
import { counsellingApi } from '../api/counsellingApi';
import { useAuth } from '../context/useAuthContext';
import { getErrorMessage } from '../utils/apiError';
import { Container, Section } from '../components/ui/Layout';
import { Button, LinkButton } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ChoiceGroup, SelectField, TextArea, TextField } from '../components/ui/Field';
import { PageHeader } from '../components/ui/Page';
import TurnstileWidget from '../components/ui/TurnstileWidget';
import { useTurnstileReady } from '../security/useTurnstileReady';

const TOPICS = [
  'Marriage & Relationships',
  'Grief & Loss',
  'Spiritual Growth',
  'Family Issues',
  'Mental & Emotional Health',
  'Career & Purpose',
  'Financial Challenges',
  'Addiction & Recovery',
  'Other',
];

const schema = z.object({
  fullName: z.string().trim().min(2, 'Enter your full name'),
  email: z.string().trim().min(1, 'Enter your email address').email('Enter a full email address, like name@example.com'),
  phoneNumber: z.string().trim().optional(),
  preferredContact: z.enum(['Email', 'Phone']),
  topic: z.string().min(1, 'Choose a topic'),
  message: z.string().trim().min(20, 'Write at least 20 characters so we can prepare'),
});
type CounsellingForm = z.infer<typeof schema>;

const PROMISES = [
  { title: 'Confidential', body: 'Everything you share is treated with complete confidentiality.' },
  { title: 'Compassionate', body: 'Our pastors seek God’s wisdom for every situation and bring it grace and care.' },
  { title: 'Followed up', body: 'We contact you within 48 hours of your request.' },
];

export default function CounsellingPage() {
  const botReady = useTurnstileReady('counselling');
  const { user, isAuthenticated } = useAuth();
  const signedIn = !!(isAuthenticated && user);
  const [submitted, setSubmitted] = useState(false);
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<CounsellingForm>({
    resolver: zodResolver(schema),
    defaultValues: {
      fullName: signedIn ? `${user?.firstName ?? ''} ${user?.lastName ?? ''}`.trim() : '',
      email: signedIn ? user?.email ?? '' : '',
      phoneNumber: '',
      preferredContact: 'Email',
      topic: '',
      message: '',
    },
  });

  const onSubmit = async (v: CounsellingForm) => {
    try {
      const res = await counsellingApi.submit({
        fullName: v.fullName,
        email: v.email,
        phoneNumber: v.phoneNumber || undefined,
        topic: v.topic,
        message: v.message,
        preferredContact: v.preferredContact,
      });
      if (res.data.isSuccess) {
        setSubmitted(true);
        window.scrollTo({ top: 0 });
      } else {
        setError('root', { message: res.data.message || 'We couldn’t send your request. Please try again.' });
      }
    } catch (err) {
      setError('root', { message: getErrorMessage(err, 'We couldn’t send your request. Please try again.') });
    }
  };

  return (
    <>
      <SEO page="/counselling" />
      <PageHeader
        crumbs={[{ to: '/', label: 'Home' }]}
        crumbLabel="Counselling"
        eyebrow="Pastoral care"
        title="Book counselling"
        lead="Confidential time with our pastoral team. Sessions hold on Thursdays at 10:00 AM; tell us what you need and we’ll arrange a time with you."
      />
      <Section>
        <Container className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-7">
            <Card padding="lg">
              {submitted ? (
                <div role="status">
                  <h2 className="text-2xl">Request received</h2>
                  <p className="mt-3 text-body">
                    Thank you for reaching out. A member of our pastoral team will contact you within 48 hours. All matters are handled with
                    complete confidentiality.
                  </p>
                  <LinkButton to="/" variant="secondary" className="mt-6">Back to home</LinkButton>
                </div>
              ) : (
                <form onSubmit={handleSubmit(onSubmit)} noValidate aria-label="Counselling request" className="space-y-6">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <TextField label="Full name" required autoComplete="name" readOnly={signedIn} error={errors.fullName?.message} {...register('fullName')} />
                    <TextField label="Email address" required type="email" autoComplete="email" readOnly={signedIn} error={errors.email?.message} {...register('email')} />
                  </div>
                  <TextField label="Phone number" hint="Optional" type="tel" autoComplete="tel" placeholder="+234 800 000 0000" {...register('phoneNumber')} />
                  <ChoiceGroup
                    legend="How should we contact you?"
                    required
                    options={[{ value: 'Email', label: 'By email' }, { value: 'Phone', label: 'By phone' }]}
                    {...register('preferredContact')}
                  />
                  <SelectField label="Topic" required error={errors.topic?.message} {...register('topic')}>
                    <option value="">Choose a topic</option>
                    {TOPICS.map((t) => <option key={t} value={t}>{t}</option>)}
                  </SelectField>
                  <TextArea label="What would you like to talk about?" required rows={6} hint="A few sentences is enough. Only our pastoral team reads this." error={errors.message?.message} {...register('message')} />
                  {!!errors.root?.message && <p role="alert" className="rounded-md bg-danger-tint px-4 py-3 text-[0.9375rem] font-medium text-danger">{errors.root.message}</p>}
                  <TurnstileWidget action="counselling" />
                  <Button type="submit" size="lg" loading={isSubmitting} disabled={!botReady} className="w-full sm:w-auto">Request counselling</Button>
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
              Would you rather we pray with you? <Link to="/prayer-request" className="font-medium text-plum underline underline-offset-4">Send a prayer request</Link>.
            </p>
          </aside>
        </Container>
      </Section>
    </>
  );
}
