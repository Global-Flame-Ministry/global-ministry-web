// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';

const auth = vi.hoisted(() => ({ register: vi.fn() }));
vi.mock('../../../api/authApi', () => ({ authApi: auth }));

import RegisterPage from '../RegisterPage';

const open = () =>
  render(
    <HelmetProvider>
      <MemoryRouter initialEntries={['/register']}>
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/login" element={<p>Sign in page</p>} />
        </Routes>
      </MemoryRouter>
    </HelmetProvider>,
  );

const fill = (email = 'grace@gmail.com') => {
  fireEvent.change(screen.getByLabelText('First name'), { target: { value: 'Grace' } });
  fireEvent.change(screen.getByLabelText('Last name'), { target: { value: 'Okafor' } });
  fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'graceo' } });
  fireEvent.change(screen.getByLabelText('Email address'), { target: { value: email } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'Strong#Pass1' } });
  fireEvent.change(screen.getByLabelText('Confirm password'), { target: { value: 'Strong#Pass1' } });
};

const box = () => screen.getByRole('checkbox', { name: /email me new posts/i }) as HTMLInputElement;

beforeEach(() => {
  auth.register.mockReset();
  auth.register.mockResolvedValue({ data: { isSuccess: true, message: 'Registration successful.' } });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('RegisterPage newsletter choice', () => {
  it('asks with a box that is not ticked for them', () => {
    open();
    expect(box().checked).toBe(false);
  });

  it('sends the choice, then shows the email window with their mail service and the newsletter note', async () => {
    open();
    fill();
    fireEvent.click(box());
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    const dialog = await screen.findByRole('dialog');
    expect(auth.register).toHaveBeenCalledWith(expect.objectContaining({ email: 'grace@gmail.com', newsletter: true }));
    expect(dialog.textContent).toContain('Account created!');
    expect(dialog.textContent).toContain('start getting new posts by email');
    expect(within(dialog).getByRole('link', { name: /Open Gmail/ })).toBeTruthy();

    fireEvent.click(within(dialog).getByRole('button', { name: 'Go to sign in' }));
    await waitFor(() => expect(screen.getByText('Sign in page')).toBeTruthy());
  });

  it('leaves the newsletter off when the box is not ticked', async () => {
    open();
    fill('grace@church.org');
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
    const dialog = await screen.findByRole('dialog');
    expect(auth.register).toHaveBeenCalledWith(expect.objectContaining({ newsletter: false }));
    expect(dialog.textContent).not.toContain('new posts by email');
  });
});
