import type { ReactNode } from 'react';
import { ExternalLink, MailOpen } from 'lucide-react';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { MAIL_PROVIDERS, providerFor, type MailProviderId } from './mailProviders';

/** Simple marks in each service's colours, so people can spot theirs at a glance. */
function ProviderMark({ id, className = 'size-9' }: { id: MailProviderId; className?: string }) {
  const tile = (bg: string, child: ReactNode) => (
    <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
      <rect width="36" height="36" rx="9" fill={bg} />
      {child}
    </svg>
  );
  switch (id) {
    case 'gmail':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <rect width="36" height="36" rx="9" fill="#fff" stroke="#e5e7eb" />
          <path d="M8 12.5v12h4V16l6 4.5 6-4.5v8.5h4v-12l-2.2-1.6L18 16.6l-7.8-5.7Z" fill="#ea4335" />
          <path d="M8 12.5v12h4V16Z" fill="#4285f4" />
          <path d="M24 16v8.5h4v-12Z" fill="#34a853" />
          <path d="M24 16l4-3.5v-.2l-2.2-1.4Z" fill="#fbbc04" />
        </svg>
      );
    case 'outlook':
      return tile('#0a64c8', <text x="18" y="24.5" textAnchor="middle" fontSize="17" fontWeight="700" fill="#fff" fontFamily="Arial, sans-serif">O</text>);
    case 'yahoo':
      return tile('#6001d2', <text x="18" y="24.5" textAnchor="middle" fontSize="15" fontWeight="800" fill="#fff" fontFamily="Arial, sans-serif">Y!</text>);
    case 'icloud':
      return tile('#3b82f6', <path d="M12.5 24.5h11.8a4.2 4.2 0 0 0 .6-8.4 6 6 0 0 0-11.5 1.6 3.4 3.4 0 0 0-.9 6.8Z" fill="#fff" />);
    case 'proton':
      return tile('#6d4aff', <path d="M12 26V10h7.2a5 5 0 0 1 0 10H15.5v6Zm3.5-9.2h3.4a1.8 1.8 0 0 0 0-3.6h-3.4Z" fill="#fff" />);
  }
}

/** The address, kept whole on one line where it fits. */
export function Address({ email }: { email: string }) {
  return <strong className="text-ink [overflow-wrap:anywhere]">{email}</strong>;
}

type Props = {
  open: boolean;
  email: string;
  onClose: () => void;
  title?: ReactNode;
  /** Replaces the default "We've sent a confirmation link to …" line. */
  description?: ReactNode;
  closeLabel?: string;
};

/**
 * Shown after a sign-up: tells people where the confirmation email went and gives them a button
 * straight to their mail, with their own service first when we can tell it from the address.
 */
export function CheckEmailModal({ open, email, onClose, title, description, closeLabel = 'I’ll do it later' }: Props) {
  const mine = providerFor(email);
  const others = MAIL_PROVIDERS.filter((p) => p.id !== mine?.id);

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title={title ?? 'You’re almost in! 🎉'}
      description={description ?? <>We’ve sent a confirmation link to <Address email={email} />. Tap the button in that email to finish.</>}
      footer={<Button variant="secondary" onClick={onClose}>{closeLabel}</Button>}
    >
      <div className="space-y-5">
        {!!mine && (
          <a
            href={mine.href}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-14 items-center gap-3 rounded-lg bg-plum px-4 py-3 font-semibold text-on-accent shadow-sm transition hover:bg-plum-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-plum focus-visible:ring-offset-2"
          >
            <ProviderMark id={mine.id} />
            <span className="flex-1">Open {mine.name}</span>
            <ExternalLink className="size-4 opacity-80" aria-hidden="true" />
          </a>
        )}

        <div>
          <p className="flex items-center gap-2 text-sm font-semibold text-ink">
            <MailOpen className="size-4 text-plum" aria-hidden="true" />
            {mine ? 'Or open another inbox' : 'Open your inbox'}
          </p>
          <ul className="mt-3 grid grid-cols-2 gap-2">
            {others.map((p) => (
              <li key={p.id}>
                <a
                  href={p.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-12 items-center gap-2.5 rounded-md border border-line bg-surface px-3 py-2 text-[0.9375rem] font-medium text-ink transition hover:border-plum hover:bg-plum-tint focus:outline-none focus-visible:ring-2 focus-visible:ring-plum"
                >
                  <ProviderMark id={p.id} className="size-7 shrink-0" />
                  <span>{p.name}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-md bg-gold/10 px-4 py-3 text-sm text-body">
          <p className="font-semibold text-ink">Can’t see it?</p>
          <p className="mt-1">
            Give it a minute, then check your <strong>Spam</strong>, <strong>Junk</strong> or <strong>Promotions</strong> folder.
            It comes from <strong>Global Flame Ministry</strong>.
          </p>
        </div>
      </div>
    </Modal>
  );
}

export default CheckEmailModal;
