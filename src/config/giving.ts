/**
 * Giving settings (safety fix before the Squad integration, FIX_PLAN Group 3).
 * Everything comes from Vercel environment variables, so it can be changed with a redeploy.
 * Nothing here handles money: the site only shows how to give.
 */

export interface BankDetails {
  accountName: string;
  accountNumber: string;
  bank: string;
}

export interface ChurchContact {
  phoneDisplay: string;
  phoneHref: string;
  email: string;
  /** https://wa.me/… link, or null when no WhatsApp number is configured. */
  whatsappHref: string | null;
}

type Env = Record<string, string | boolean | undefined>;

const text = (env: Env, key: string) => {
  const v = env[key];
  return typeof v === 'string' ? v.trim() : '';
};

/** The bank transfer block shows only when all three values are set. */
export function readBankDetails(env: Env): BankDetails | null {
  const accountName = text(env, 'VITE_GIVE_ACCOUNT_NAME');
  const accountNumber = text(env, 'VITE_GIVE_ACCOUNT_NUMBER').replace(/\s+/g, '');
  const bank = text(env, 'VITE_GIVE_ACCOUNT_BANK');
  if (!accountName || !bank || !/^\d{6,20}$/.test(accountNumber)) return null;
  return { accountName, accountNumber, bank };
}

// The church's published contact details (as on the Contact page).
const DEFAULT_PHONE = '+2348138163685';
const DEFAULT_EMAIL = 'info@globalflameministry.org';

const formatNigerianPhone = (digits: string) =>
  digits.startsWith('234') && digits.length === 13
    ? `(+234) ${digits.slice(3, 6)} ${digits.slice(6, 9)} ${digits.slice(9)}`
    : `+${digits}`;

export function readChurchContact(env: Env): ChurchContact {
  const phoneDigits = (text(env, 'VITE_CHURCH_PHONE') || DEFAULT_PHONE).replace(/\D/g, '');
  const email = text(env, 'VITE_CHURCH_EMAIL') || DEFAULT_EMAIL;
  const whatsappDigits = text(env, 'VITE_CHURCH_WHATSAPP').replace(/\D/g, '');
  return {
    phoneDisplay: formatNigerianPhone(phoneDigits),
    phoneHref: `tel:+${phoneDigits}`,
    email,
    whatsappHref: whatsappDigits.length >= 10 ? `https://wa.me/${whatsappDigits}` : null,
  };
}
