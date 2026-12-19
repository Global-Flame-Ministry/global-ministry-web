import { describe, expect, it } from 'vitest';
import { CHURCH_BANK, readBankDetails, readChurchContact } from '../giving';

const bankEnv = {
  VITE_GIVE_ACCOUNT_NAME: 'Global Flame Ministry',
  VITE_GIVE_ACCOUNT_NUMBER: '0123 456 789',
  VITE_GIVE_ACCOUNT_BANK: 'GTBank',
};

describe('readBankDetails', () => {
  it('returns the details when all three are set (spaces removed from the number)', () => {
    expect(readBankDetails(bankEnv)).toEqual({ accountName: 'Global Flame Ministry', accountNumber: '0123456789', bank: 'GTBank' });
  });

  it('shows the ministry account (Access Bank) when nothing is set', () => {
    expect(readBankDetails({})).toEqual({ accountName: 'Global Flame Ministry', accountNumber: '0011627860', bank: 'Access Bank' });
  });

  it.each(['VITE_GIVE_ACCOUNT_NAME', 'VITE_GIVE_ACCOUNT_NUMBER', 'VITE_GIVE_ACCOUNT_BANK'])(
    'keeps the ministry account when %s is missing',
    (key) => {
      expect(readBankDetails({ ...bankEnv, [key]: '' })).toEqual(CHURCH_BANK);
    },
  );

  it('keeps the ministry account when the account number is not digits', () => {
    expect(readBankDetails({ ...bankEnv, VITE_GIVE_ACCOUNT_NUMBER: 'TBC' })).toEqual(CHURCH_BANK);
  });
});

describe('readChurchContact', () => {
  it('uses the published phone and email by default, with no WhatsApp', () => {
    expect(readChurchContact({})).toEqual({
      phoneDisplay: '(+234) 813 816 3685',
      phoneHref: 'tel:+2348138163685',
      email: 'info@globalflameministry.org',
      whatsappHref: null,
    });
  });

  it('builds a wa.me link when a WhatsApp number is set', () => {
    expect(readChurchContact({ VITE_CHURCH_WHATSAPP: '+234 813 000 1111' }).whatsappHref).toBe('https://wa.me/2348130001111');
  });
});
