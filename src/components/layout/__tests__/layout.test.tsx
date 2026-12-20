// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { AuthContext, type AuthContextType } from '../../../context/useAuthContext';
import { queryClient } from '../../../queryClient';
import Navbar from '../Navbar';
import Footer from '../Footer';

afterEach(cleanup);

const auth = (over: Partial<AuthContextType> = {}): AuthContextType => ({
  user: null, isAuthenticated: false, authReady: true, isAdmin: false, isMainAdmin: false, isYouthMember: false,
  login: vi.fn(), logout: vi.fn(), ...over,
});

function renderNav(path = '/', a = auth()) {
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider value={a}>
        <MemoryRouter initialEntries={[path]}>
          <Navbar />
        </MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>,
  );
}

describe('Navbar', () => {
  it('has a skip link, the logo home link and a Give button', () => {
    renderNav();
    expect(screen.getByText('Skip to content').getAttribute('href')).toBe('#main');
    expect(screen.getByRole('link', { name: 'Global Flame Ministry, home' }).getAttribute('href')).toBe('/');
    expect(screen.getAllByRole('link', { name: 'Give' })[0].getAttribute('href')).toBe('/give');
  });

  it('marks the current page in the main nav', () => {
    renderNav('/sermons');
    const nav = screen.getAllByRole('navigation', { name: 'Main' })[0];
    expect(within(nav).getByRole('link', { name: 'Sermons' }).getAttribute('aria-current')).toBe('page');
  });

  it('opens About as a disclosure menu and closes it with Escape', () => {
    renderNav();
    const about = screen.getByRole('button', { name: 'About' });
    expect(about.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(about);
    expect(about.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('link', { name: /Co-pastor/ }).textContent).toContain('Pastor Faith Danjuma');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(about.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(about);
  });

  it('opens the phone drawer as a modal dialog, closes on Escape and returns focus', () => {
    renderNav();
    const menu = screen.getByRole('button', { name: 'Open menu' });
    fireEvent.click(menu);
    const drawer = screen.getByRole('dialog', { name: 'Menu' });
    expect(drawer.getAttribute('aria-modal')).toBe('true');
    expect(menu.getAttribute('aria-expanded')).toBe('true');
    expect(within(drawer).getByRole('link', { name: 'Plan a visit' })).toBeTruthy();
    expect(within(drawer).getByRole('link', { name: 'Log in' })).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(menu);
  });

  it('shows account links instead of Log in when signed in', () => {
    renderNav('/', auth({ isAuthenticated: true, isAdmin: true }));
    expect(screen.queryByRole('link', { name: 'Log in' })).toBeNull();
    expect(screen.getByRole('link', { name: 'My account' }).getAttribute('href')).toBe('/dashboard');
    expect(screen.getByRole('link', { name: 'Admin' }).getAttribute('href')).toBe('/admin');
  });
});

describe('Footer', () => {
  it('lists the confirmed service times, contact links and labelled social links', () => {
    render(<MemoryRouter><Footer /></MemoryRouter>);
    const text = document.body.textContent ?? '';
    expect(text).toContain('Tue · Power Service · 3:00 PM');
    expect(text).toContain('Sat · Morning Glory · 6:30 AM');
    expect(text).toContain('Sat · Discipleship Class · 8:00 AM');
    expect(text).toContain('Thu · Counselling Session · 10:00 AM');
    expect(screen.getByRole('link', { name: '+234 813 816 3685' }).getAttribute('href')).toBe('tel:+2348138163685');
    for (const s of ['Facebook', 'Instagram', 'YouTube']) {
      expect(screen.getByRole('link', { name: `${s} (opens in a new tab)` }).getAttribute('rel')).toContain('noopener');
    }
  });
});
