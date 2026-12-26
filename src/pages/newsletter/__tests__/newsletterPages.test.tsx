// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const api = vi.hoisted(() => ({
  confirm: vi.fn(),
  unsubscribe: vi.fn(),
  resubscribe: vi.fn(),
  getPreferences: vi.fn(),
  savePreferences: vi.fn(),
}));
vi.mock('../../../api/newsletterApi', async (orig) => ({
  ...(await orig<typeof import('../../../api/newsletterApi')>()),
  newsletterApi: api,
}));

import NewsletterConfirm from '../NewsletterConfirm';
import NewsletterUnsubscribe from '../NewsletterUnsubscribe';
import NewsletterPreferences from '../NewsletterPreferences';

const TOKEN = 'a'.repeat(43);
const open = (el: React.ReactNode, url: string) =>
  render(
    <HelmetProvider>
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <MemoryRouter initialEntries={[url]}>{el}</MemoryRouter>
      </QueryClientProvider>
    </HelmetProvider>,
  );

beforeEach(() => Object.values(api).forEach((f) => f.mockReset()));
afterEach(cleanup);

describe('newsletter pages', () => {
  it('confirm waits for a tap (mail scanners open links) and then links to preferences', async () => {
    api.confirm.mockResolvedValue({ status: 'confirmed', email: 'ada@example.com', topics: ['Blog'], preferencesToken: 'b'.repeat(43) });
    open(<NewsletterConfirm />, `/newsletter/confirm?token=${TOKEN}`);
    expect(api.confirm).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Yes, subscribe me' }));
    expect(await screen.findByText('You’re subscribed')).toBeTruthy();
    expect(api.confirm).toHaveBeenCalledWith(TOKEN);
    expect(screen.getByRole('link', { name: 'Choose what you get' }).getAttribute('href')).toBe(`/newsletter/preferences?token=${'b'.repeat(43)}`);
  });

  it('a damaged link explains itself and calls nothing', () => {
    open(<NewsletterConfirm />, '/newsletter/confirm?token=short');
    expect(screen.getByText('This link isn’t complete')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Yes, subscribe me' })).toBeNull();
  });

  it('unsubscribe takes one tap and offers to come back with a new confirmation', async () => {
    api.unsubscribe.mockResolvedValue({ status: 'unsubscribed' });
    api.resubscribe.mockResolvedValue({ message: 'Check your inbox for a link.' });
    open(<NewsletterUnsubscribe />, `/newsletter/unsubscribe?token=${TOKEN}`);
    expect(api.unsubscribe).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Unsubscribe' }));
    expect(await screen.findByText('You’re unsubscribed')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /resubscribe/ }));
    expect(await screen.findByText('Check your inbox for a link.')).toBeTruthy();
    expect(api.resubscribe).toHaveBeenCalledWith(TOKEN);
  });

  it('preferences load and save the topics', async () => {
    api.getPreferences.mockResolvedValue({ email: 'ada@example.com', name: 'Ada', status: 'Active', topics: ['Blog'] });
    api.savePreferences.mockResolvedValue({ email: 'ada@example.com', name: 'Ada', status: 'Active', topics: ['Blog', 'Events'] });
    open(<NewsletterPreferences />, `/newsletter/preferences?token=${TOKEN}`);
    const events = await screen.findByLabelText('Events');
    expect((screen.getByLabelText('New blog posts') as HTMLInputElement).checked).toBe(true);
    fireEvent.click(events);
    fireEvent.click(screen.getByRole('button', { name: 'Save my choices' }));
    expect(await screen.findByText('Saved. Thank you!')).toBeTruthy();
    expect(api.savePreferences).toHaveBeenCalledWith(TOKEN, { name: 'Ada', topics: ['Blog', 'Events'] });
  });

  it('preferences refuse to save with nothing ticked', async () => {
    api.getPreferences.mockResolvedValue({ email: 'ada@example.com', name: null, status: 'Active', topics: ['Blog'] });
    open(<NewsletterPreferences />, `/newsletter/preferences?token=${TOKEN}`);
    fireEvent.click(await screen.findByLabelText('New blog posts'));
    fireEvent.click(screen.getByRole('button', { name: 'Save my choices' }));
    expect((await screen.findByRole('alert')).textContent).toContain('Choose at least one');
    expect(api.savePreferences).not.toHaveBeenCalled();
  });
});
