/**
 * Mail services we can open straight from the "Check your email" window, so people don't have to
 * find their mail app themselves. Gmail opens on a search for our emails (spam included).
 */
export type MailProviderId = 'gmail' | 'outlook' | 'yahoo' | 'icloud' | 'proton';

export type MailProvider = {
  id: MailProviderId;
  name: string;
  href: string;
  domains: string[];
};

export const MAIL_PROVIDERS: MailProvider[] = [
  {
    id: 'gmail',
    name: 'Gmail',
    href: 'https://mail.google.com/mail/u/0/#search/from%3Aglobalflameministry.org+in%3Aanywhere',
    domains: ['gmail.com', 'googlemail.com'],
  },
  {
    id: 'outlook',
    name: 'Outlook',
    href: 'https://outlook.live.com/mail/0/',
    domains: ['outlook.com', 'hotmail.com', 'live.com', 'msn.com', 'hotmail.co.uk', 'outlook.co.uk', 'live.co.uk'],
  },
  {
    id: 'yahoo',
    name: 'Yahoo Mail',
    href: 'https://mail.yahoo.com/',
    domains: ['yahoo.com', 'ymail.com', 'rocketmail.com', 'yahoo.co.uk', 'yahoo.ca'],
  },
  {
    id: 'icloud',
    name: 'iCloud Mail',
    href: 'https://www.icloud.com/mail/',
    domains: ['icloud.com', 'me.com', 'mac.com'],
  },
  {
    id: 'proton',
    name: 'Proton Mail',
    href: 'https://mail.proton.me/',
    domains: ['proton.me', 'protonmail.com', 'pm.me'],
  },
];

/** The service that hosts this address, if we know it. */
export function providerFor(email: string): MailProvider | undefined {
  const domain = email.trim().toLowerCase().split('@')[1] ?? '';
  return MAIL_PROVIDERS.find((p) => p.domains.includes(domain));
}
