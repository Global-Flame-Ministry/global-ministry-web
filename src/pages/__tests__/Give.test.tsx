// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import Give from '../Give';

function renderGiveAsGuest() {
  return render(
    <HelmetProvider>
      <MemoryRouter initialEntries={['/give']}>
        <Routes>
          <Route path="/give" element={<Give />} />
          <Route path="/login" element={<p>LOGIN PAGE</p>} />
        </Routes>
      </MemoryRouter>
    </HelmetProvider>,
  );
}

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

describe('Give page (giving safety fix)', () => {
  it('is shown to guests: no redirect to login, no payment form', () => {
    renderGiveAsGuest();
    expect(screen.getByRole('heading', { name: 'Card and USSD giving is coming soon' })).toBeTruthy();
    expect(screen.queryByText('LOGIN PAGE')).toBeNull();
    expect(screen.queryByLabelText(/amount/i)).toBeNull();
    expect(document.querySelector('form')).toBeNull();
  });

  it('with nothing configured shows the ministry Access Bank account, in-person giving and contact details', () => {
    vi.stubEnv('VITE_GIVE_ACCOUNT_NAME', '');
    vi.stubEnv('VITE_GIVE_ACCOUNT_NUMBER', '');
    vi.stubEnv('VITE_GIVE_ACCOUNT_BANK', '');
    renderGiveAsGuest();
    expect(screen.getByRole('heading', { name: 'Give by bank transfer' })).toBeTruthy();
    expect(screen.getByText('0011627860')).toBeTruthy();
    expect(screen.getByText('Access Bank')).toBeTruthy();
    expect(screen.getByText('Global Flame Ministry')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Give in person' })).toBeTruthy();
    expect(screen.getByRole('link', { name: /info@globalflameministry\.org/ }).getAttribute('href')).toMatch(/^mailto:/);
    expect(screen.getByRole('link', { name: /813 816 3685/ }).getAttribute('href')).toBe('tel:+2348138163685');
  });

  it('shows the bank transfer block with a copy button when the account is configured', () => {
    vi.stubEnv('VITE_GIVE_ACCOUNT_NAME', 'Global Flame Ministry');
    vi.stubEnv('VITE_GIVE_ACCOUNT_NUMBER', '0123456789');
    vi.stubEnv('VITE_GIVE_ACCOUNT_BANK', 'GTBank');
    renderGiveAsGuest();
    expect(screen.getByRole('heading', { name: 'Give by bank transfer' })).toBeTruthy();
    expect(screen.getByText('0123456789')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Copy account number' })).toBeTruthy();
  });

  it('the copy icon copies only the account number', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    renderGiveAsGuest();
    fireEvent.click(screen.getByRole('button', { name: 'Copy account number' }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('0011627860'));
    expect(await screen.findByRole('button', { name: 'Account number copied' })).toBeTruthy();
  });
});
