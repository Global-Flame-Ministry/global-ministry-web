import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Copy } from 'lucide-react';
import SEO from '../components/SEO';
import { readBankDetails, readChurchContact } from '../config/giving';
import { Container, Section } from '../components/ui/Layout';
import { Card } from '../components/ui/Card';
import { notify } from '../components/ui/notify';
import { PageHeader } from '../components/ui/Page';

/**
 * Give. Online giving moves to Squad (FIX_PLAN Group 3); until then the ministry's bank account
 * leads the page, with a one-tap copy of the account number for transfers. No sign-in, and nothing
 * here takes payments.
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
            <Card padding="lg" className="border-plum/30 ring-1 ring-plum/10">
              <p className="text-xs font-semibold uppercase tracking-[0.1em] text-plum">Tithes, offerings and seeds</p>
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
                <h2 id="bank-heading" className="text-2xl">Give by bank transfer</h2>
                <span className="rounded-full bg-plum-tint px-2.5 py-1 text-xs font-semibold text-plum">₦ Naira account</span>
              </div>
              <p className="mt-2 text-body">Tap the copy icon to copy the account number, then paste it in your banking app.</p>
              <dl className="mt-5 divide-y divide-line border-y border-line">
                <div className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr] sm:items-center">
                  <dt className="text-sm text-muted">Account number</dt>
                  <dd className="flex flex-nowrap items-center gap-2 sm:gap-3">
                    <span className="whitespace-nowrap text-[clamp(1.25rem,6.4vw,1.875rem)] font-semibold tracking-[0.06em] text-ink tnum">{bank.accountNumber}</span>
                    <button
                      type="button"
                      onClick={copyAccountNumber}
                      aria-label={copied ? 'Account number copied' : 'Copy account number'}
                      title="Copy account number"
                      className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-line-strong bg-surface text-ink transition-colors hover:border-plum hover:text-plum focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-plum"
                    >
                      {copied ? <Check className="size-5 text-success" aria-hidden="true" /> : <Copy className="size-5" aria-hidden="true" />}
                    </button>
                    <span aria-live="polite" className="sr-only">{copied ? 'Account number copied' : ''}</span>
                  </dd>
                </div>
                <div className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr]">
                  <dt className="text-sm text-muted">Account name</dt>
                  <dd className="font-semibold text-ink">{bank.accountName}</dd>
                </div>
                <div className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr]">
                  <dt className="text-sm text-muted">Bank</dt>
                  <dd className="font-semibold text-ink">{bank.bank}</dd>
                </div>
                <div className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr]">
                  <dt className="text-sm text-muted">Currency</dt>
                  <dd className="font-semibold text-ink">Nigerian Naira (NGN, ₦)</dd>
                </div>
              </dl>
              <p className="mt-4 rounded-md bg-subtle px-4 py-3 text-[0.9375rem] text-body">
                <span className="font-semibold text-ink">Giving from outside Nigeria?</span> This account receives Naira only.
                Please <a href="#contact-heading" className={linkCls}>contact us</a> and we’ll share the best way to give from abroad.
              </p>
              <p className="mt-4 text-[0.9375rem] text-body">Please add what it’s for (for example “Tithe”, “Offering” or “Building”) in the transfer note.</p>
            </Card>

            <Card padding="lg">
              <p className="text-xs font-semibold uppercase tracking-[0.1em] text-plum">Give online</p>
              <h2 id="online-giving-heading" className="mt-2 text-xl">Card and USSD giving is coming soon</h2>
              <p className="mt-3 text-body">
                We’re setting up secure online giving by card and USSD. Until then, the bank transfer above or giving in person works
                perfectly. Thank you for your generosity.
              </p>
            </Card>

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
