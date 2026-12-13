// @vitest-environment jsdom
import { useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Switch } from '../Switch';

afterEach(cleanup);

function Harness({ disabled }: { disabled?: boolean }) {
  const [on, setOn] = useState(false);
  return <Switch checked={on} onToggle={() => setOn((v) => !v)} disabled={disabled}>Publish now</Switch>;
}

describe('Switch', () => {
  it('is a focusable, named switch that reports its state', () => {
    render(<Harness />);
    const sw = screen.getByRole('switch', { name: 'Publish now' });
    expect(sw.tagName).toBe('BUTTON'); // a real button: Tab reaches it, Space and Enter press it
    expect(sw.getAttribute('aria-checked')).toBe('false');
    fireEvent.click(sw);
    expect(sw.getAttribute('aria-checked')).toBe('true');
  });

  it('does not toggle when disabled', () => {
    render(<Harness disabled />);
    const sw = screen.getByRole('switch', { name: 'Publish now' });
    fireEvent.click(sw);
    expect(sw.getAttribute('aria-checked')).toBe('false');
  });
});
