import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import SEO from '../components/SEO';
import { contactApi } from '../api/contactApi';
import { getErrorMessage } from '../utils/apiError';
import { serviceTimes } from '../utils/serviceTimes';
import { readChurchContact } from '../config/giving';
import { CHURCH } from '../seo/site';
import { Container, Section } from '../components/ui/Layout';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { SelectField, TextArea, TextField } from '../components/ui/Field';
import { SuccessState } from '../components/ui/States';
import { MapFacade } from '../components/ui/MapFacade';
import { PageHeader } from '../components/ui/Page';
import TurnstileWidget from '../components/ui/TurnstileWidget';
import { useTurnstileReady } from '../security/useTurnstileReady';

const TOPIC_OPTIONS = [
  { label: 'General enquiry', value: 'General' },
  { label: 'Join request', value: 'JoinRequest' },
  { label: 'Counselling', value: 'Counselling' },
  { label: 'Feedback', value: 'Feedback' },
] as const;

const schema = z.object({
  firstName: z.string().trim().min(2, 'Enter your first name'),
  lastName: z.string().trim().min(2, 'Enter your last name'),
  email: z.string().trim().min(1, 'Enter your email address').email('Enter a full email address, like name@example.com'),
  phoneNumber: z.string().trim().optional(),
  type: z.enum(['General', 'JoinRequest', 'Counselling', 'Feedback']), // enum names (API-008)
  message: z.string().trim().min(10, 'Write at least 10 characters so we can help'),
});
type FormData = z.infer<typeof schema>;

const linkCls = 'text-ink underline decoration-line-strong underline-offset-4 hover:decoration-plum';

export default function Contact() {
  const botReady = useTurnstileReady('contact');
  const contact = readChurchContact(import.meta.env);
  const [submitted, setSubmitted] = useState(false);
  const { register, handleSubmit, reset, setError, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { type: 'General' },
  });

  const onSubmit = async (data: FormData) => {
    try {
      const response = await contactApi.create({
        fullName: `${data.firstName} ${data.lastName}`.trim(),
        email: data.email,
        phoneNumber: data.phoneNumber || undefined,
        message: data.message,
        type: data.type,
      });
      if (response.data.isSuccess) {
        setSubmitted(true);
        reset();
      } else {
        setError('root', { message: response.data.message || 'We couldn’t send your message. Please try again.' });
      }
    } catch (error: unknown) {
      setError('root', { message: getErrorMessage(error) });
    }
  };

  return (
    <>
      <SEO page="/contact" />
      <PageHeader
        crumbs={[{ to: '/', label: 'Home' }]}
        crumbLabel="Contact"
        title="Get in touch"
        lead="Have a question, a prayer request, or just want to say hello? We’d love to hear from you."
      />
      <Section>
        <Container className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-7">
            <Card padding="lg">
              {submitted ? (
                <SuccessState
                  title="Message sent"
                  description="Thank you for reaching out. We’ll get back to you soon."
                  action={<Button variant="secondary" onClick={() => setSubmitted(false)}>Send another message</Button>}
                />
              ) : (
                <form onSubmit={handleSubmit(onSubmit)} noValidate aria-label="Contact form" className="space-y-5">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <TextField label="First name" required autoComplete="given-name" error={errors.firstName?.message} {...register('firstName')} />
                    <TextField label="Last name" required autoComplete="family-name" error={errors.lastName?.message} {...register('lastName')} />
                  </div>
                  <TextField label="Email address" required type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
                  <TextField label="Phone number" hint="Optional" type="tel" autoComplete="tel" placeholder="+234 800 000 0000" {...register('phoneNumber')} />
                  <SelectField label="Topic" {...register('type')}>
                    {TOPIC_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </SelectField>
                  <TextArea label="Message" required rows={5} placeholder="How can we help you?" error={errors.message?.message} {...register('message')} />
                  {!!errors.root?.message && <p role="alert" className="rounded-md bg-danger-tint px-4 py-3 text-[0.9375rem] font-medium text-danger">{errors.root.message}</p>}
                  <TurnstileWidget action="contact" />
                  <Button type="submit" size="lg" loading={isSubmitting} disabled={!botReady} className="w-full sm:w-auto">Send message</Button>
                </form>
              )}
            </Card>
          </div>

          <aside className="space-y-8 lg:col-span-5">
            <dl className="space-y-6">
              <div>
                <dt className="font-semibold text-ink">Visit us</dt>
                <dd className="mt-1 text-body">{CHURCH.streetAddress.replace('Off', 'off')}, {CHURCH.locality}, {CHURCH.region}, Nigeria</dd>
                <dd className="mt-2">
                  <ul className="space-y-0.5 text-[0.9375rem] text-body">{serviceTimes().map((t) => <li key={t}>{t}</li>)}</ul>
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-ink">Call us</dt>
                <dd className="mt-1"><a href={contact.phoneHref} className={linkCls}>{contact.phoneDisplay}</a></dd>
                <dd className="text-sm text-muted">Monday to Friday, 9 AM to 4 PM</dd>
              </div>
              {!!contact.whatsappHref && (
                <div>
                  <dt className="font-semibold text-ink">WhatsApp</dt>
                  <dd className="mt-1"><a href={contact.whatsappHref} target="_blank" rel="noopener noreferrer" className={linkCls}>Message us on WhatsApp<span className="sr-only"> (opens in a new tab)</span></a></dd>
                </div>
              )}
              <div>
                <dt className="font-semibold text-ink">Email us</dt>
                <dd className="mt-1"><a href={`mailto:${contact.email}`} className={`${linkCls} break-all`}>{contact.email}</a></dd>
              </div>
            </dl>
            <MapFacade query="Zarmaganda, Diye, Off Rayfield Road, Jos, Plateau State, Nigeria" title="Map showing Global Flame Ministry, Jos" />
          </aside>
        </Container>
      </Section>
    </>
  );
}
