// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { providerFor } from '../mailProviders';

const subscribe = vi.fn();
vi.mock('../../../api/newsletterApi', async (orig) => ({
  ...(await orig<typeof import('../../../api/newsletterApi')>()),
  newsletterApi: { subscribe: (...a: unknown[]) => subscribe(...a) },
}));

import { NewsletterSignup } from '../NewsletterSignup';

const signUp = async (email: string) => {
  render(<MemoryRouter><NewsletterSignup source="home" /></MemoryRouter>);
  fireEvent.change(screen.getByLabelText('Email address'), { target: { value: email } });
  fireEvent.click(screen.getByRole('button', { name: 'Subscribe' }));
  return screen.findByRole('dialog');
};

beforeEach(() => {
  subscribe.mockReset();
  subscribe.mockResolvedValue({ message: 'Please check your inbox.' });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('providerFor', () => {
  it('knows the common services and ignores case and spaces', () => {
    expect(providerFor(' Ada@GMAIL.com ')?.id).toBe('gmail');
    expect(providerFor('a@hotmail.com')?.id).toBe('outlook');
    expect(providerFor('a@ymail.com')?.id).toBe('yahoo');
    expect(providerFor('a@me.com')?.id).toBe('icloud');
    expect(providerFor('a@pm.me')?.id).toBe('proton');
    expect(providerFor('a@church.org')).toBeUndefined();
    expect(providerFor('nonsense')).toBeUndefined();
  });
});

describe('Check your email window', () => {
  it('opens after signing up, names the address and puts their own service first', async () => {
    const dialog = await signUp('ada@gmail.com');
    expect(dialog.textContent).toContain('ada@gmail.com');
    const open = within(dialog).getByRole('link', { name: /Open Gmail/ });
    expect(open.getAttribute('href')).toContain('mail.google.com');
    expect(open.getAttribute('target')).toBe('_blank');
    expect(open.getAttribute('rel')).toContain('noopener');
    // Gmail isn't listed twice; the others are there.
    expect(within(dialog).getAllByRole('link', { name: /Gmail/ })).toHaveLength(1);
    expect(within(dialog).getByRole('link', { name: 'Outlook' })).toBeTruthy();
    expect(dialog.textContent).toContain('Spam');
  });

  it('lists every service when the address is on a domain we don’t know', async () => {
    const dialog = await signUp('ada@church.org');
    expect(within(dialog).queryByRole('link', { name: /^Open / })).toBeNull();
    expect(within(dialog).getAllByRole('link')).toHaveLength(5);
  });

  it('closes, and can be opened again from the thank-you message', async () => {
    const dialog = await signUp('ada@yahoo.com');
    fireEvent.click(within(dialog).getByRole('button', { name: 'I’ll do it later' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Open my email' }));
    expect(within(screen.getByRole('dialog')).getByRole('link', { name: /Open Yahoo Mail/ })).toBeTruthy();
  });

  it('does not open when sign-up fails', async () => {
    subscribe.mockReset();
    const fail = Promise.reject(new Error('Network Error'));
    fail.catch(() => {});
    subscribe.mockReturnValue(fail);
    render(<MemoryRouter><NewsletterSignup source="home" /></MemoryRouter>);
    fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'ada@gmail.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Subscribe' }));
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
