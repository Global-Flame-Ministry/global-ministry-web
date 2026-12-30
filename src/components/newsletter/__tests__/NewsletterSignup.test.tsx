// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const subscribe = vi.fn();
// A failing call is made outside the spy: the spy would leave its own copy of the rejection unhandled.
const net = vi.hoisted(() => ({ down: false }));
vi.mock('../../../api/newsletterApi', async (orig) => ({
  ...(await orig<typeof import('../../../api/newsletterApi')>()),
  newsletterApi: {
    subscribe: (...a: unknown[]) => (net.down ? Promise.reject(new Error('Network Error')) : subscribe(...a)),
  },
}));

import { NewsletterSignup } from '../NewsletterSignup';

const show = (props: Partial<Parameters<typeof NewsletterSignup>[0]> = {}) =>
  render(<MemoryRouter><NewsletterSignup source="home" {...props} /></MemoryRouter>);

beforeEach(() => {
  subscribe.mockReset();
  net.down = false;
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('NewsletterSignup', () => {
  it('ticks blog posts and announcements for them, and leaves events off', () => {
    show();
    expect((screen.getByLabelText('New blog posts') as HTMLInputElement).checked).toBe(true);
    expect((screen.getByLabelText('Announcements and church news') as HTMLInputElement).checked).toBe(true);
    expect((screen.getByLabelText('Events') as HTMLInputElement).checked).toBe(false);
  });

  it('has a labelled email field and sends the address, topics and source', async () => {
    subscribe.mockResolvedValue({ message: 'Please check your inbox.' });
    show({ source: 'post' });
    fireEvent.change(screen.getByLabelText('Email address'), { target: { value: ' ada@example.com ' } });
    fireEvent.click(screen.getByLabelText('Events'));
    fireEvent.click(screen.getByRole('button', { name: 'Subscribe' }));

    expect(await screen.findByText('Please check your inbox.')).toBeTruthy();
    expect(subscribe).toHaveBeenCalledWith({ email: 'ada@example.com', topics: ['Blog', 'Announcements', 'Events'], source: 'post', website: undefined });
    expect(screen.getByRole('status')).toBeTruthy();
  });

  it('shows a mistake next to the form without calling the server', async () => {
    show();
    fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'not-an-email' } });
    fireEvent.click(screen.getByRole('button', { name: 'Subscribe' }));
    expect((await screen.findByRole('alert')).textContent).toContain('valid email');
    expect(screen.getByLabelText('Email address').getAttribute('aria-invalid')).toBe('true');
    expect(subscribe).not.toHaveBeenCalled();
  });

  it('needs at least one topic', async () => {
    show();
    fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'ada@example.com' } });
    fireEvent.click(screen.getByLabelText('New blog posts'));
    fireEvent.click(screen.getByLabelText('Announcements and church news'));
    fireEvent.click(screen.getByRole('button', { name: 'Subscribe' }));
    expect((await screen.findByRole('alert')).textContent).toContain('at least one');
    expect(subscribe).not.toHaveBeenCalled();
  });

  it('shows the server error and keeps the address', async () => {
    net.down = true;
    show();
    fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'ada@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Subscribe' }));
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect((screen.getByLabelText('Email address') as HTMLInputElement).value).toBe('ada@example.com');
  });

  it('sends the hidden bot field when it is filled', async () => {
    subscribe.mockResolvedValue({ message: 'ok' });
    const { container } = show();
    const trap = container.querySelector('input[name="website"]')!;
    expect(trap.getAttribute('tabindex')).toBe('-1');
    fireEvent.change(trap, { target: { value: 'spam' } });
    fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'bot@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Subscribe' }));
    await waitFor(() => expect(subscribe).toHaveBeenCalled());
    expect(subscribe.mock.calls[0][0].website).toBe('spam');
  });

  it('the card and footer strip skip the topic boxes and sign up for blog posts and announcements', async () => {
    subscribe.mockResolvedValue({ message: 'ok' });
    show({ layout: 'strip', source: 'footer', heading: 'Footer heading' });
    expect(screen.getByRole('heading', { name: 'Footer heading' })).toBeTruthy();
    expect(screen.queryByLabelText('Events')).toBeNull();
    fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'ada@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Subscribe' }));
    await waitFor(() => expect(subscribe).toHaveBeenCalledWith(expect.objectContaining({ topics: ['Blog', 'Announcements'], source: 'footer' })));
  });
});
