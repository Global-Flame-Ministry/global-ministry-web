import { useState } from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import {
  Landmark, Building2, Sprout, Globe, Clock, Copy, Check,
  Phone, Mail, MessageCircle, Church, HeartHandshake,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { readBankDetails, readChurchContact } from '../config/giving';

/**
 * Give page (giving safety fix). Online giving is being moved to Squad (FIX_PLAN Group 3); until then
 * this page explains the other ways to give. No sign-in is needed, nothing here takes payments, and
 * every block is optional so the page looks complete whatever is configured.
 */

const PURPOSES = [
  { label: 'Tithe and Offering', icon: Landmark, desc: 'Your tenth returned to God, and thanksgiving to him.' },
  { label: 'Building Projects', icon: Building2, desc: "Expanding God's house." },
  { label: 'Children & Youth', icon: Sprout, desc: 'Planting seeds in young hearts.' },
  { label: 'Home of Love', icon: Globe, desc: 'Serving our society through love.' },
];

export default function GivePage() {
  const bank = readBankDetails(import.meta.env);
  const contact = readChurchContact(import.meta.env);
  const [copied, setCopied] = useState(false);

  const copyAccountNumber = async () => {
    if (!bank) return;
    try {
      await navigator.clipboard.writeText(bank.accountNumber);
      setCopied(true);
      toast.success('Account number copied');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Could not copy. Please copy the number by hand.');
    }
  };

  return (
    <>
      <SEO
        title="Give"
        description="Support the work of Global Flame Ministry. Online giving is coming soon; give by bank transfer or in person, or contact us about giving."
        url="https://www.globalflameministry.org/give"
      />
      <main className="min-h-screen bg-[#f9f9ff] pt-24 pb-20">
        <div className="max-w-3xl mx-auto px-4 md:px-8">
          {/* ── Heading ── */}
          <header className="text-center mb-10">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#712ae2] mb-3">Give</p>
            <h1 className="text-2xl md:text-4xl font-bold text-[#1a1c20] mb-4">
              Partner with us in the work of the Kingdom
            </h1>
            <p className="text-sm md:text-base text-[#51424f] max-w-xl mx-auto leading-relaxed">
              “Each of you should give what you have decided in your heart to give, not reluctantly or under
              compulsion, for God loves a cheerful giver.”
              <span className="block mt-1 text-xs font-semibold text-[#5b0064]">2 Corinthians 9:7</span>
            </p>
          </header>

          {/* ── Coming soon ── */}
          <section
            aria-labelledby="online-giving-heading"
            className="rounded-2xl bg-gradient-to-br from-[#5b0064] to-[#712ae2] text-white p-6 md:p-8 mb-6 shadow-lg"
          >
            <div className="flex items-start gap-4">
              <div className="w-11 h-11 rounded-full bg-white/15 flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h2 id="online-giving-heading" className="text-lg md:text-xl font-bold mb-1">
                  Online giving is coming soon
                </h2>
                <p className="text-sm text-white/85 leading-relaxed">
                  We're setting up secure online giving by card, bank transfer and USSD. Until it's ready,
                  you can give in any of the ways below. Thank you for your generosity.
                </p>
              </div>
            </div>
          </section>

          <div className={`grid gap-6 mb-6 ${bank ? 'md:grid-cols-2' : ''}`}>
            {/* ── Bank transfer (only when configured) ── */}
            {!!bank && (
              <section aria-labelledby="bank-heading" className="rounded-2xl bg-white border border-[#e2e2e8] p-6">
                <div className="flex items-center gap-2 mb-4">
                  <Landmark className="w-5 h-5 text-[#5b0064]" aria-hidden="true" />
                  <h2 id="bank-heading" className="font-bold text-[#1a1c20]">Give by bank transfer</h2>
                </div>
                <dl className="space-y-3 text-sm">
                  <div>
                    <dt className="text-[11px] uppercase tracking-widest text-[#51424f]">Account name</dt>
                    <dd className="font-semibold text-[#1a1c20]">{bank.accountName}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] uppercase tracking-widest text-[#51424f]">Account number</dt>
                    <dd className="flex items-center gap-3">
                      <span className="font-mono text-lg font-bold text-[#1a1c20] tracking-wider">{bank.accountNumber}</span>
                      <button
                        type="button"
                        onClick={copyAccountNumber}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#e2e2e8] text-xs font-semibold text-[#5b0064] hover:border-[#712ae2] transition-colors"
                        aria-label="Copy account number"
                      >
                        {copied ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5" aria-hidden="true" />}
                        {copied ? 'Copied' : 'Copy'}
                      </button>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] uppercase tracking-widest text-[#51424f]">Bank</dt>
                    <dd className="font-semibold text-[#1a1c20]">{bank.bank}</dd>
                  </div>
                </dl>
                <p className="mt-4 text-xs text-[#51424f] leading-relaxed">
                  Please add what it's for (for example “Tithe” or “Building”) in the transfer note.
                </p>
              </section>
            )}

            {/* ── In person ── */}
            <section aria-labelledby="in-person-heading" className="rounded-2xl bg-white border border-[#e2e2e8] p-6">
              <div className="flex items-center gap-2 mb-3">
                <Church className="w-5 h-5 text-[#5b0064]" aria-hidden="true" />
                <h2 id="in-person-heading" className="font-bold text-[#1a1c20]">Give in person</h2>
              </div>
              <p className="text-sm text-[#51424f] leading-relaxed">
                You can give during any of our services. Our ushers will be glad to help.{' '}
                <Link to="/plan-your-visit" className="font-semibold text-[#5b0064] underline-offset-2 hover:underline">
                  Plan your visit
                </Link>
                .
              </p>
            </section>
          </div>

          {/* ── Contact ── */}
          <section aria-labelledby="contact-heading" className="rounded-2xl bg-white border border-[#e2e2e8] p-6 mb-10">
            <div className="flex items-center gap-2 mb-3">
              <HeartHandshake className="w-5 h-5 text-[#5b0064]" aria-hidden="true" />
              <h2 id="contact-heading" className="font-bold text-[#1a1c20]">Questions about giving?</h2>
            </div>
            <p className="text-sm text-[#51424f] mb-4">We're happy to help. Reach us on:</p>
            <ul className="flex flex-wrap gap-3 text-sm">
              <li>
                <a href={contact.phoneHref} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#f3f3f8] text-[#1a1c20] font-semibold hover:bg-[#ece6f5] transition-colors">
                  <Phone className="w-4 h-4 text-[#5b0064]" aria-hidden="true" /> {contact.phoneDisplay}
                </a>
              </li>
              {!!contact.whatsappHref && (
                <li>
                  <a href={contact.whatsappHref} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#f3f3f8] text-[#1a1c20] font-semibold hover:bg-[#ece6f5] transition-colors">
                    <MessageCircle className="w-4 h-4 text-[#5b0064]" aria-hidden="true" /> WhatsApp
                  </a>
                </li>
              )}
              <li>
                <a href={`mailto:${contact.email}?subject=${encodeURIComponent('Giving enquiry')}`} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#f3f3f8] text-[#1a1c20] font-semibold hover:bg-[#ece6f5] transition-colors">
                  <Mail className="w-4 h-4 text-[#5b0064]" aria-hidden="true" /> {contact.email}
                </a>
              </li>
            </ul>
          </section>

          {/* ── What giving supports ── */}
          <section aria-labelledby="supports-heading">
            <h2 id="supports-heading" className="text-center text-sm font-bold uppercase tracking-[0.2em] text-[#51424f] mb-4">
              What your giving supports
            </h2>
            <ul className="grid grid-cols-2 gap-3">
              {PURPOSES.map(({ label, icon: Icon, desc }) => (
                <li key={label} className="flex flex-col items-center text-center p-4 rounded-xl bg-white border border-[#e2e2e8]">
                  <div className="w-9 h-9 rounded-full bg-[#f3f3f8] text-[#5b0064] flex items-center justify-center mb-2">
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <h3 className="text-xs font-bold text-[#1a1c20] mb-0.5">{label}</h3>
                  <p className="text-[11px] text-[#51424f] leading-relaxed">{desc}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>
    </>
  );
}
