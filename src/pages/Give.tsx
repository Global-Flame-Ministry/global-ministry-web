import { useState } from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import { readBankDetails, readChurchContact } from '../config/giving';
import { Container, Section } from '../components/ui/Layout';
import { Card } from '../components/ui/Card';
import { notify } from '../components/ui/notify';
import { PageHeader } from '../components/ui/Page';
import { Button } from '../components/ui/Button';

/**
 * Give. Online giving moves to Squad (FIX_PLAN Group 3); until then this page explains the other
 * ways to give. No sign-in, nothing here takes payments, and every block is optional so the page
 * looks complete whatever is configured.
 *
 * Squad slots in by replacing the body of the "Give online" card with the payment button and
 * amount field: the card, its heading and its place on the page stay the same.
 */

const PURPOSES = [
  { label: 'Tithe and offering', desc: 'Your tenth returned to God, and thanksgiving to Him.' },
  { label: 'Building projects', desc: 'Expanding God’s house.' },
  { label: 'Children and youth', desc: 'Planting seeds in young hearts.' },
  { label: 'Home of Love', desc: 'Serving our society through love.' },
];

const linkCls = 'font-medium text-ink underline decoration-line-strong underline-offset-4 hover:decoration-plum';

export default function GivePage() {
  const bank = readBankDetails(import.meta.env);
  const contact = readChurchContact(import.meta.env);
  const [copied, setCopied] = useState(false);

  const copyAccountNumber = async () => {
    if (!bank) return;
    try {
      await navigator.clipboard.writeText(bank.accountNumber);
      setCopied(true);
      notify.success('Account number copied');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      notify.error('Could not copy. Please copy the number by hand.');
    }
  };

  return (
    <>
      <SEO page="/give" />
      <PageHeader
        crumbs={[{ to: '/', label: 'Home' }]}
        crumbLabel="Give"
        title="Partner with us in the work of the Kingdom"
        lead={
          <>
            “Each of you should give what you have decided in your heart to give, not reluctantly or under compulsion, for God loves a
            cheerful giver.” <span className="whitespace-nowrap text-muted">2 Corinthians 9:7</span>
          </>
        }
      />
      <Section>
        <Container className="grid gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="space-y-6 lg:col-span-7">
            <Card padding="lg">
              <p className="text-xs font-semibold uppercase tracking-[0.1em] text-plum">Give online</p>
              <h2 id="online-giving-heading" className="mt-2 text-2xl">Online giving is coming soon</h2>
              <p className="mt-3 text-body">
                We’re setting up secure online giving by card, bank transfer and USSD. Until it’s ready, you can give in any of the ways
                below. Thank you for your generosity.
              </p>
            </Card>

            {!!bank && (
              <Card padding="lg">
                <h2 id="bank-heading" className="text-xl">Give by bank transfer</h2>
                <dl className="mt-5 divide-y divide-line border-y border-line">
                  <div className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr]">
                    <dt className="text-sm text-muted">Account name</dt>
                    <dd className="font-semibold text-ink">{bank.accountName}</dd>
                  </div>
                  <div className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr] sm:items-center">
                    <dt className="text-sm text-muted">Account number</dt>
                    <dd className="flex flex-wrap items-center gap-3">
                      <span className="text-xl font-semibold tracking-[0.06em] text-ink tnum">{bank.accountNumber}</span>
                      <Button size="sm" variant="secondary" onClick={copyAccountNumber} aria-label="Copy account number">
                        {copied ? 'Copied' : 'Copy'}
                      </Button>
                    </dd>
                  </div>
                  <div className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr]">
                    <dt className="text-sm text-muted">Bank</dt>
                    <dd className="font-semibold text-ink">{bank.bank}</dd>
                  </div>
                </dl>
                <p className="mt-4 text-[0.9375rem] text-body">Please add what it’s for (for example “Tithe” or “Building”) in the transfer note.</p>
              </Card>
            )}

            <Card padding="lg">
              <h2 id="in-person-heading" className="text-xl">Give in person</h2>
              <p className="mt-3 text-body">
                You can give during any of our services. Our ushers will be glad to help. <Link to="/plan-your-visit" className={linkCls}>Plan your visit</Link>.
              </p>
            </Card>
          </div>

          <aside className="space-y-10 lg:col-span-5">
            <section aria-labelledby="supports-heading">
              <h2 id="supports-heading" className="text-xl">What your giving supports</h2>
              <ul className="mt-4 divide-y divide-line border-y border-line">
                {PURPOSES.map((p) => (
                  <li key={p.label} className="py-4">
                    <h3 className="font-semibold text-ink">{p.label}</h3>
                    <p className="mt-0.5 text-[0.9375rem] text-body">{p.desc}</p>
                  </li>
                ))}
              </ul>
            </section>
            <section aria-labelledby="contact-heading">
              <h2 id="contact-heading" className="text-xl">Questions about giving?</h2>
              <p className="mt-2 text-body">We’re happy to help.</p>
              <ul className="mt-4 space-y-2">
                <li><a href={contact.phoneHref} className={linkCls}>{contact.phoneDisplay}</a></li>
                {!!contact.whatsappHref && (
                  <li><a href={contact.whatsappHref} target="_blank" rel="noopener noreferrer" className={linkCls}>WhatsApp us<span className="sr-only"> (opens in a new tab)</span></a></li>
                )}
                <li><a href={`mailto:${contact.email}?subject=${encodeURIComponent('Giving enquiry')}`} className={`${linkCls} break-all`}>{contact.email}</a></li>
              </ul>
            </section>
          </aside>
        </Container>
      </Section>
    </>
  );
}
