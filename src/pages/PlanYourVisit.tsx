import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import SEO from '../components/SEO';
import { responsive } from '../utils/responsiveImage';
import { serviceList } from '../utils/serviceTimes';
import { readChurchContact } from '../config/giving';
import { CHURCH } from '../seo/site';
import { SERVICE_NOTES } from '../content/church';
import { visitLink, visitSchema, type VisitForm } from '../utils/visitPlan';
import { Container, Section, SectionHeading } from '../components/ui/Layout';
import { Button, LinkButton } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ChoiceGroup, SelectField, TextArea, TextField } from '../components/ui/Field';
import { Photo } from '../components/ui/Photo';
import { PageHeader } from '../components/ui/Page';

const MAPS_URL = 'https://www.google.com/maps/search/?api=1&query=Global+Flame+Ministry,+Zarmaganda,+Diye,+off+Rayfield+Road,+Jos';

function VisitFormCard() {
  const contact = readChurchContact(import.meta.env);
  const services = serviceList();
  const [link, setLink] = useState<string | null>(null);
  const { register, handleSubmit, control, formState: { errors } } = useForm<VisitForm>({
    resolver: zodResolver(visitSchema),
    defaultValues: { fullName: '', phone: '', area: '', service: '', message: '' },
  });
  const from = useWatch({ control, name: 'from' });
  const via = contact.whatsappHref ? 'WhatsApp' : 'email';

  const onSubmit = (v: VisitForm) => {
    const href = visitLink(v, contact);
    setLink(href);
    window.open(href, contact.whatsappHref ? '_blank' : '_self', 'noopener');
  };

  return (
    <Card padding="lg">
      <h2 id="visit-form-title" className="text-2xl">Let us know you’re coming</h2>
      <p className="mt-2 text-body">
        Fill this in and we’ll open {via} with your details written out. Press send there and our team will be ready for you.
      </p>
      <form onSubmit={handleSubmit(onSubmit)} noValidate aria-labelledby="visit-form-title" className="mt-7 space-y-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField label="Full name" required autoComplete="name" error={errors.fullName?.message} {...register('fullName')} />
          <TextField label="Phone number" required type="tel" autoComplete="tel" placeholder="+234 800 000 0000" error={errors.phone?.message} {...register('phone')} />
        </div>
        <ChoiceGroup
          legend="Where are you coming from?"
          required
          options={[
            { value: 'jos', label: 'Inside Jos', hint: 'Plateau State' },
            { value: 'outside', label: 'Outside Jos', hint: 'Travelling in from another city or state' },
          ]}
          error={errors.from?.message}
          {...register('from')}
        />
        <TextField
          label={from === 'outside' ? 'Your city and pickup point' : 'Your area'}
          required
          placeholder={from === 'outside' ? 'e.g. Abuja, Area 11, near Shoprite' : 'e.g. Rayfield'}
          error={errors.area?.message}
          {...register('area')}
        />
        <SelectField label="Which service will you attend?" required error={errors.service?.message} {...register('service')}>
          <option value="">Choose a service</option>
          {services.map((s) => (
            <option key={s.name} value={`${s.name} (${s.day}, ${s.time})`}>{s.day}, {s.name}, {s.time}</option>
          ))}
        </SelectField>
        <ChoiceGroup
          legend={from === 'outside' ? 'Would you like ministry bus transport?' : 'Would you like a pickup within Jos?'}
          required
          options={[
            { value: 'yes', label: 'Yes, please' },
            { value: 'no', label: from === 'outside' ? 'No, I’ll drive myself' : 'No, I’ll make my own way' },
          ]}
          error={errors.transport?.message}
          {...register('transport')}
        />
        <TextArea label="Anything else we should know?" hint="Optional. Accessibility needs, questions or a prayer request." rows={3} error={errors.message?.message} {...register('message')} />
        <Button type="submit" size="lg" className="w-full sm:w-auto">Continue in {via}</Button>
        {!!link && (
          <p className="text-[0.9375rem] text-body" role="status">
            Nothing opened? <a href={link} className="font-medium text-plum underline underline-offset-4">Open {via} again</a>, or call us on{' '}
            <a href={contact.phoneHref} className="font-medium text-plum underline underline-offset-4">{contact.phoneDisplay}</a>.
          </p>
        )}
      </form>
    </Card>
  );
}

export default function PlanYourVisit() {
  const contact = readChurchContact(import.meta.env);
  return (
    <>
      <SEO page="/plan-your-visit" />
      <PageHeader
        crumbs={[{ to: '/', label: 'Home' }]}
        crumbLabel="Plan your visit"
        eyebrow="We’re expecting you"
        title="Plan your visit"
        lead="Whether you’re just around the corner or travelling from afar, we want your first visit to feel like coming home."
        aside={<Photo image={responsive('auditorium.jpg')} alt="The Global Flame auditorium at night" sizes="(min-width: 1024px) 520px, 100vw" ratio="aspect-[4/3]" priority />}
      >
        <div className="flex flex-col gap-3 xs:flex-row">
          <LinkButton href={MAPS_URL} size="lg">Get directions</LinkButton>
          <LinkButton href="#visit-form" variant="secondary" size="lg">Let us know you’re coming</LinkButton>
        </div>
      </PageHeader>

      <Section>
        <Container>
          <SectionHeading title="Our weekly services" lead="Come as you are. Everyone is welcome." />
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {serviceList().map((s) => (
              <li key={s.name} className="rounded-lg border border-line bg-surface p-5">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">{s.day}</p>
                <h3 className="mt-1.5 text-lg font-semibold">{s.name}</h3>
                <p className="text-[0.9375rem] font-medium text-ink tnum">{s.time}{s.until ? ` – ${s.until}` : ''}</p>
                <p className="mt-2 text-[0.9375rem] text-body">{SERVICE_NOTES[s.name]}</p>
              </li>
            ))}
          </ul>
        </Container>
      </Section>

      <Section tone="surface" className="border-y border-line">
        <Container className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-5">
            <h2 className="text-2xl sm:text-[2.25rem] sm:leading-[1.15]">Getting here</h2>
            <dl className="mt-6 space-y-5">
              <div>
                <dt className="text-sm font-semibold text-muted">Address</dt>
                <dd className="mt-1 text-ink">{CHURCH.streetAddress.replace('Off', 'off')}, {CHURCH.locality}, {CHURCH.region}</dd>
              </div>
              <div>
                <dt className="text-sm font-semibold text-muted">Call{contact.whatsappHref ? ' or WhatsApp' : ''}</dt>
                <dd className="mt-1"><a href={contact.phoneHref} className="text-ink underline decoration-line-strong underline-offset-4 hover:decoration-plum">{contact.phoneDisplay}</a></dd>
              </div>
              <div>
                <dt className="text-sm font-semibold text-muted">Travelling from another city?</dt>
                <dd className="mt-1 text-body">Tell us below and we’ll help with ministry bus transport.</dd>
              </div>
            </dl>
            <LinkButton href={MAPS_URL} variant="secondary" className="mt-7">Open in Google Maps</LinkButton>
            <Photo image={responsive('auditoruimout.jpg')} alt="The auditorium and grounds from above" sizes="(min-width: 1024px) 460px, 100vw" ratio="aspect-[16/10]" className="mt-8" />
          </div>
          <div id="visit-form" className="scroll-mt-24 lg:col-span-7">
            <VisitFormCard />
          </div>
        </Container>
      </Section>
    </>
  );
}
