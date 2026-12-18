// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { PasswordField } from '../Field';

afterEach(cleanup);

describe('PasswordField', () => {
  it('is labelled, starts hidden, and the button shows and hides it', () => {
    render(<PasswordField label="Password" error="Password is required" />);
    const input = screen.getByLabelText('Password');
    expect(input).toHaveProperty('type', 'password');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toBeTruthy();

    const toggle = screen.getByRole('button', { name: /show password/i });
    expect(toggle.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(toggle);
    expect(input).toHaveProperty('type', 'text');
    expect(screen.getByRole('button', { name: /hide password/i }).getAttribute('aria-pressed')).toBe('true');
  });
});
