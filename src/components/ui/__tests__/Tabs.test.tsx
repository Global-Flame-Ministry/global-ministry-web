// @vitest-environment jsdom
import { useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { TabList, TabPanel } from '../Tabs';

afterEach(cleanup);

const TABS = [{ key: 'a', label: 'Alpha' }, { key: 'b', label: 'Beta' }, { key: 'c', label: 'Gamma' }] as const;

function Harness() {
  const [v, setV] = useState<'a' | 'b' | 'c'>('a');
  return (
    <>
      <TabList id="t" label="Sections" tabs={[...TABS]} value={v} onChange={setV} />
      <TabPanel id="t" tab={v}>Panel {v}</TabPanel>
    </>
  );
}

describe('TabList', () => {
  it('follows the ARIA tabs pattern with arrow, Home and End keys', () => {
    render(<Harness />);
    const [a, b, c] = screen.getAllByRole('tab');
    expect(a.getAttribute('aria-selected')).toBe('true');
    expect(b.tabIndex).toBe(-1);
    expect(screen.getByRole('tabpanel').getAttribute('aria-labelledby')).toBe(a.id);

    fireEvent.keyDown(a, { key: 'ArrowRight' });
    expect(b.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(b);
    expect(screen.getByRole('tabpanel').textContent).toBe('Panel b');

    fireEvent.keyDown(b, { key: 'End' });
    expect(c.getAttribute('aria-selected')).toBe('true');
    fireEvent.keyDown(c, { key: 'ArrowRight' }); // wraps
    expect(a.getAttribute('aria-selected')).toBe('true');
    fireEvent.keyDown(a, { key: 'ArrowLeft' }); // wraps back
    expect(c.getAttribute('aria-selected')).toBe('true');
  });
});
